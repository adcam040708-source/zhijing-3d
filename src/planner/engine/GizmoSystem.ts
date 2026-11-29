import * as THREE from 'three'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import { usePlannerStore } from '../store/usePlannerStore'
import { rad2deg } from './calc'

export class GizmoSystem {
  private scene: THREE.Scene
  private camera: THREE.Camera
  private domElement: HTMLElement
  private controls: TransformControls
  private gizmoHelper: THREE.Object3D
  private attachedObject: THREE.Object3D | null = null
  private orbitControls: { enabled: boolean } | null = null
  private bottomProxy: THREE.Object3D
  private isDragging = false

  constructor(scene: THREE.Scene, camera: THREE.Camera, domElement: HTMLElement, orbitControls?: { enabled: boolean }) {
    this.scene = scene
    this.camera = camera
    this.domElement = domElement
    this.orbitControls = orbitControls || null

    this.bottomProxy = new THREE.Object3D()
    this.scene.add(this.bottomProxy)

    this.controls = new TransformControls(camera, domElement)
    this.controls.size = 0.75
    // Three.js r169+ TransformControls 通过 getHelper() 返回可挂载到 Scene 的 Object3D
    const maybeGetHelper = (this.controls as unknown as { getHelper?: () => THREE.Object3D }).getHelper
    this.gizmoHelper = typeof maybeGetHelper === 'function' ? maybeGetHelper.call(this.controls) : (this.controls as unknown as THREE.Object3D)
    this.scene.add(this.gizmoHelper)

    // Prevent orbit controls when dragging gizmo
    this.controls.addEventListener('dragging-changed', (event: any) => {
      this.isDragging = event.value
      if (this.orbitControls) {
        this.orbitControls.enabled = !event.value
      }
    })

    // Sync back to store when object changes
    this.controls.addEventListener('objectChange', () => {
      this.syncToStore()
    })

    // Listen for W/E/R hotkeys
    window.addEventListener('keydown', this.handleKeyDown)
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    // Ignore while composing (e.g. Chinese IME), with modifiers held, or while
    // the user is typing into any form control or editable region.
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.target instanceof HTMLElement) {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return
    }
    const key = e.key.toLowerCase()
    if (key === 'w') {
      this.setMode('translate')
    } else if (key === 'e') {
      this.setMode('rotate')
    } else if (key === 'r') {
      this.setMode('scale')
    }
  }

  setMode(mode: 'translate' | 'rotate' | 'scale') {
    this.controls.setMode(mode)
  }

  attach(object: THREE.Object3D | null) {
    if (!object) {
      this.detach()
      return
    }
    this.attachedObject = object
    const userData = object.userData || {}

    if (userData.cameraId || userData.actorId) {
      if (!this.isDragging) {
        this.bottomProxy.position.set(object.position.x, 0, object.position.z)
        this.bottomProxy.rotation.set(0, object.rotation.y, 0)
      }
      if (this.controls.object !== this.bottomProxy) {
        this.controls.attach(this.bottomProxy)
      }
    } else {
      if (this.controls.object !== object) {
        this.controls.attach(object)
      }
    }
  }

  detach() {
    this.attachedObject = null
    this.controls.detach()
  }

  private syncToStore() {
    if (!this.attachedObject || !this.controls.object) return
    const obj = this.attachedObject
    const target = this.controls.object
    const state = usePlannerStore.getState()
    const userData = obj.userData || {}

    const newX = Math.round(target.position.x * 100) / 100
    const newZ = Math.round(target.position.z * 100) / 100
    const yaw = Math.round(rad2deg(target.rotation.y) * 10) / 10

    if (userData.cameraId) {
      const cam = state.project.cameras.find(c => c.id === userData.cameraId)
      if (!cam) return
      let newY = cam.position.y
      if (Math.abs(target.position.y) > 0.001) {
        newY = Math.max(0.05, Math.round((cam.position.y + target.position.y) * 100) / 100)
        target.position.y = 0
      }
      state.updateCamera(userData.cameraId, {
        position: { x: newX, y: newY, z: newZ },
        rotation: { yaw, pitch: cam.rotation.pitch, roll: cam.rotation.roll },
      })
    } else if (userData.actorId) {
      if (Math.abs(target.position.y) > 0.001) {
        target.position.y = 0
      }
      state.updateActor(userData.actorId, {
        position: { x: newX, y: 0, z: newZ },
        rotation: { yaw, pitch: 0, roll: 0 },
      })
    } else if (userData.objectId || userData.objectType) {
      const id = userData.objectId
      if (!id) return
      const pos = {
        x: Math.round(target.position.x * 100) / 100,
        y: Math.round(target.position.y * 100) / 100,
        z: Math.round(target.position.z * 100) / 100,
      }
      const rot = {
        yaw: Math.round(rad2deg(target.rotation.y) * 10) / 10,
        pitch: Math.round(rad2deg(target.rotation.x) * 10) / 10,
        roll: Math.round(rad2deg(target.rotation.z) * 10) / 10,
      }
      state.updateObject(id, { position: pos, rotation: rot })
    }
  }

  dispose() {
    window.removeEventListener('keydown', this.handleKeyDown)
    this.controls.dispose()
    this.scene.remove(this.gizmoHelper)
    this.scene.remove(this.bottomProxy)
  }
}
