/**
 * CameraRig — Camera cone visualization and management.
 *
 * Each "camera" in the planner is represented as a 3D cone (frustum visualization)
 * with a position, rotation, and optical properties. This module handles:
 * - Creating/updating/deleting camera 3D objects
 * - Visualizing FOV as cone angle
 * - Highlighting selected camera
 * - Displaying camera name labels
 */

import * as THREE from 'three'
import { Camera, Position3D, Rotation3D } from '../types/camera'
import { PathPoint } from '../types/project'
import { calcFOV, calcDOF, deg2rad, generateId, sampleCameraPathAtTime } from './calc'
import { SENSOR_PRESETS } from '../presets/sensors'

const DEFAULT_CAMERA_COLOR = 0x7c83ff
const SELECTED_CAMERA_COLOR = 0xffd93d

export class CameraRig {
  private scene: THREE.Scene
  private cameras: Map<string, CameraData> = new Map()
  private selectedId: string | null = null

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  /** Add a new camera to the scene */
  addCamera(params: Partial<Camera> = {}): Camera {
    const id = params.id || generateId()
    const sensor = SENSOR_PRESETS.find(p => p.name === 'full_frame')!

    const camera: Camera = {
      id,
      name: params.name || `CAM-${this.cameras.size + 1}`,
      focal: params.focal || 50,
      sensorW: params.sensorW || sensor.w,
      sensorH: params.sensorH || sensor.h,
      fstop: params.fstop || 2.8,
      focusDist: params.focusDist || 5,
      height: params.height || 1.6,
      position: params.position || { x: 0, y: 1.6, z: 5 },
      rotation: params.rotation || { yaw: 0, pitch: 0, roll: 0 },
      fov: 0,
      dof: { near: 0, far: Infinity, range: Infinity },
      color: params.color || DEFAULT_CAMERA_COLOR,
      movement: params.movement,
      script: params.script,
    }

    // Calculate optical properties
    camera.fov = calcFOV(camera.sensorH, camera.focal)
    camera.dof = calcDOF(camera.focal, camera.fstop, camera.focusDist, camera.sensorH)

    // Create 3D representation
    const group = this.createCameraMesh(camera)
    this.scene.add(group)

    this.cameras.set(id, { camera, group })
    return camera
  }

  /** Update camera parameters and refresh 3D visualization */
  updateCamera(id: string, params: Partial<Camera>): Camera | null {
    const data = this.cameras.get(id)
    if (!data) return null

    // Merge params
    Object.assign(data.camera, params)

    // Recalculate optics
    data.camera.fov = calcFOV(data.camera.sensorH, data.camera.focal)
    data.camera.dof = calcDOF(
      data.camera.focal, data.camera.fstop,
      data.camera.focusDist, data.camera.sensorH
    )

    // Rebuild mesh
    this.scene.remove(data.group)
    data.group = this.createCameraMesh(data.camera)
    this.scene.add(data.group)

    // Update selection highlight
    if (id === this.selectedId) {
      this.highlightCamera(id)
    }

    return data.camera
  }

  /** Delete a camera */
  deleteCamera(id: string): boolean {
    const data = this.cameras.get(id)
    if (!data) return false

    this.scene.remove(data.group)
    data.group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose())
        } else {
          child.material.dispose()
        }
      }
    })
    this.cameras.delete(id)

    if (this.selectedId === id) {
      this.selectedId = null
    }

    return true
  }

  /** Select a camera by ID */
  selectCamera(id: string | null): void {
    // Remove previous highlight
    if (this.selectedId) {
      this.highlightCamera(this.selectedId, false)
    }
    this.selectedId = id
    if (id) {
      this.highlightCamera(id, true)
    }
  }

  /** Get selected camera ID */
  getSelectedId(): string | null {
    return this.selectedId
  }

  /** Get camera data by ID */
  getCamera(id: string): Camera | null {
    return this.cameras.get(id)?.camera || null
  }

  /** Get all cameras */
  getAllCameras(): Camera[] {
    return Array.from(this.cameras.values()).map(d => d.camera)
  }

  /** Get 3D group for a camera (used by RayPicker) */
  getMeshGroup(id: string): THREE.Group | null {
    return this.cameras.get(id)?.group || null
  }

  /** Get all mesh groups (used by RayPicker) */
  getAllMeshGroups(): THREE.Group[] {
    return Array.from(this.cameras.values()).map(d => d.group)
  }

  /** Set camera position directly (e.g., from drag) */
  setCameraPosition(id: string, position: Position3D): void {
    const data = this.cameras.get(id)
    if (!data) return
    data.camera.position = position
    data.group.position.set(position.x, position.y, position.z)

    data.group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData.part === 'standPole') {
        const poleGeo = new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.01, position.y), 8)
        child.geometry.dispose()
        child.geometry = poleGeo
        child.position.y = -position.y / 2
      } else if (child instanceof THREE.Mesh && (child.userData.part === 'groundRing' || child.userData.part === 'groundArrow')) {
        child.position.y = -position.y + 0.015
      }
    })
  }

  /** Set camera rotation (e.g., from property panel) */
  setCameraRotation(id: string, rotation: Rotation3D): void {
    const data = this.cameras.get(id)
    if (!data) return
    data.camera.rotation = rotation
    data.group.rotation.order = 'YXZ'
    data.group.rotation.set(
      deg2rad(rotation.pitch),
      deg2rad(rotation.yaw),
      deg2rad(rotation.roll)
    )
  }

  /** Update focus distance and focal handle position */
  setFocusDistance(id: string, focusDist: number): void {
    const data = this.cameras.get(id)
    if (!data) return
    data.camera.focusDist = focusDist
    
    // Update focal handle position
    data.group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData.part === 'focalHandle') {
        child.position.z = -focusDist
      }
    })
  }

  /** Timeline playback: move cameras along their path keyframes */
  updatePlayback(pathPoints: PathPoint[], normalizedTime: number): void {
    for (const [id] of this.cameras) {
      const sample = sampleCameraPathAtTime(pathPoints, id, normalizedTime)
      if (!sample) continue
      this.setCameraPosition(id, sample.position)
      this.setCameraRotation(id, sample.rotation)
    }
  }

  /** Clear all cameras */
  clearAll(): void {
    for (const [id] of this.cameras) {
      this.deleteCamera(id)
    }
  }

  // --- Private helpers ---

  private createCameraMesh(camera: Camera): THREE.Group {
    const group = new THREE.Group()
    group.userData = { cameraId: camera.id }
    // Match PerspectiveCamera / viewfinder: look down local -Z, Euler YXZ
    group.rotation.order = 'YXZ'

    // Camera body (small box)
    const bodyGeo = new THREE.BoxGeometry(0.3, 0.2, 0.4)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: camera.color,
      metalness: 0.6,
      roughness: 0.3,
    })
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    body.castShadow = true
    body.userData = { cameraId: camera.id, part: 'body' }
    group.add(body)

    // Lens (points local -Z, same as Three.js camera forward)
    const lensGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.2, 16)
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      metalness: 0.8,
      roughness: 0.2,
    })
    const lens = new THREE.Mesh(lensGeo, lensMat)
    lens.rotation.x = Math.PI / 2
    lens.position.z = -0.3
    lens.userData = { cameraId: camera.id, part: 'lens' }
    group.add(lens)

    // Focal Length handle (golden sphere in front along -Z)
    const handleGeo = new THREE.SphereGeometry(0.12, 16, 16)
    const handleMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 })
    const handle = new THREE.Mesh(handleGeo, handleMat)
    handle.position.z = -camera.focusDist
    handle.userData = { isFocalHandle: true, cameraId: camera.id, part: 'focalHandle' }
    handle.visible = false
    group.add(handle)

    // Stand pole connecting ground base (y = -position.y) to camera body (y = 0)
    const poleGeo = new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.01, camera.position.y), 8)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.5, roughness: 0.5 })
    const pole = new THREE.Mesh(poleGeo, poleMat)
    pole.position.y = -camera.position.y / 2
    pole.userData = { cameraId: camera.id, part: 'standPole' }
    group.add(pole)

    // Ground Ring lying flat on floor (y = -camera.position.y + 0.015)
    const ringGeo = new THREE.RingGeometry(0.35, 0.45, 32)
    const ringMat = new THREE.MeshBasicMaterial({ color: camera.color, side: THREE.DoubleSide })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = -camera.position.y + 0.015
    ring.userData = { cameraId: camera.id, part: 'groundRing' }
    group.add(ring)

    // Direction arrow on ground pointing local -Z (camera forward)
    const arrowGeo = new THREE.ConeGeometry(0.12, 0.25, 3)
    const arrowMat = new THREE.MeshBasicMaterial({ color: camera.color })
    const arrow = new THREE.Mesh(arrowGeo, arrowMat)
    arrow.rotation.x = -Math.PI / 2
    arrow.position.set(0, -camera.position.y + 0.015, -0.45)
    arrow.userData = { cameraId: camera.id, part: 'groundArrow' }
    group.add(arrow)

    group.position.set(camera.position.x, camera.position.y, camera.position.z)
    group.rotation.set(
      deg2rad(camera.rotation.pitch),
      deg2rad(camera.rotation.yaw),
      deg2rad(camera.rotation.roll)
    )

    return group
  }

  private highlightCamera(id: string, highlight = true): void {
    const data = this.cameras.get(id)
    if (!data) return

    const color = highlight ? SELECTED_CAMERA_COLOR : data.camera.color
    data.group.traverse((child) => {
      if (child instanceof THREE.Mesh && (child.userData.part === 'body' || child.userData.part === 'groundRing' || child.userData.part === 'groundArrow')) {
        (child.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial).color.setHex(color)
      }
      if (child instanceof THREE.Mesh && child.userData.part === 'focalHandle') {
        child.visible = highlight
      }
    })
  }
}

interface CameraData {
  camera: Camera
  group: THREE.Group
}
