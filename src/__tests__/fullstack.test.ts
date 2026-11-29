import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { calcDOF, calcFOV } from '../planner/engine/calc'
import { usePlannerStore } from '../planner/store/usePlannerStore'
import { createEmptyProject } from '../planner/types/project'

// @ts-expect-error ESM server module tested directly via Node HTTP
import { createApp } from '../../server/index.mjs'

describe('光学计算与编辑器 Store 隔离测试', () => {
  it('能正确计算 50mm 全画幅镜头的垂直视场角 FOV 与景深 DOF', () => {
    const fov = calcFOV(24, 50)
    expect(fov).toBeCloseTo(27.0, 1)

    const dof = calcDOF(50, 2.8, 5, 24)
    expect(dof.near).toBeLessThan(5)
    expect(dof.far).toBeGreaterThan(5)
    expect(dof.range).toBeGreaterThan(0)
  })

  it('切换加载不同项目时应清空 undo/redo 历史栈并选中首个机位', () => {
    const projA = createEmptyProject()
    projA.cameras.push({
      id: 'cam-a1',
      name: 'CAM-A1',
      focal: 50,
      sensorW: 36,
      sensorH: 24,
      fstop: 2.8,
      focusDist: 4,
      height: 1.6,
      position: { x: 0, y: 1.6, z: 4 },
      rotation: { yaw: 0, pitch: 0, roll: 0 },
      fov: 27,
      dof: { near: 3.5, far: 4.6, range: 1.1 },
      color: 0x7c83ff,
    })

    const store = usePlannerStore.getState()
    store.loadProject(projA)
    expect(usePlannerStore.getState().selectedCameraId).toBe('cam-a1')

    // 在项目 A 中执行一次修改产生撤销记录
    store.updateCamera('cam-a1', { focal: 85 })
    expect(usePlannerStore.getState().project.cameras[0].focal).toBe(85)

    // 切换到项目 B：历史栈应被清空，执行 undo 不应回退到项目 A
    const projB = createEmptyProject()
    store.loadProject(projB)
    expect(usePlannerStore.getState().selectedCameraId).toBeNull()
    expect(usePlannerStore.getState().project.cameras.length).toBe(0)

    store.undo()
    expect(usePlannerStore.getState().project.cameras.length).toBe(0)
  })
})

describe('全栈后端 API 与 SQLite 持久化集成测试', () => {
  let server: Server
  let baseUrl = ''
  let dbClose: () => void

  beforeAll(async () => {
    const { app, db } = createApp(':memory:')
    dbClose = () => db.close()
    await new Promise<void>(resolve => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo
        baseUrl = `http://127.0.0.1:${addr.port}`
        resolve()
      })
    })
  })

  afterAll(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()))
    dbClose?.()
  })

  it('支持注册登录、模板实例化、项目保存、镜头同步、导出归档与多用户隔离', async () => {
    // 1. 公开统计与模板列表
    const statsRes = await fetch(`${baseUrl}/api/stats`)
    expect(statsRes.status).toBe(200)
    const stats = await statsRes.json()
    expect(stats.templateCount).toBe(6)

    const tplRes = await fetch(`${baseUrl}/api/templates`)
    expect(tplRes.status).toBe(200)
    const tplJson = await tplRes.json()
    expect(tplJson.templates.length).toBe(6)
    const firstTplId = tplJson.templates[0].id

    // 2. 用户 A 注册与登录
    const regARes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'director_a@zhijing3d.com',
        password: 'password123',
        nickname: '导演甲',
      }),
    })
    expect(regARes.status).toBe(201)
    const regA = await regARes.json()
    expect(regA.token).toBeTruthy()

    const loginARes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'director_a@zhijing3d.com',
        password: 'password123',
      }),
    })
    expect(loginARes.status).toBe(200)
    const { token: tokenA } = await loginARes.json()

    // 3. 基于模板创建项目并校验镜头明细
    const useTplRes = await fetch(`${baseUrl}/api/templates/${firstTplId}/use`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ title: '测试咖啡馆预演' }),
    })
    expect(useTplRes.status).toBe(201)
    const createdProj = (await useTplRes.json()).project
    expect(createdProj.title).toBe('测试咖啡馆预演')
    expect(createdProj.cameraCount).toBeGreaterThan(0)

    // 4. 更新项目机位并保存
    const updatedData = structuredClone(createdProj.projectData)
    updatedData.cameras[0].focal = 35
    const putRes = await fetch(`${baseUrl}/api/projects/${createdProj.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        title: '测试咖啡馆预演-修改版',
        projectData: updatedData,
      }),
    })
    expect(putRes.status).toBe(200)
    const putJson = await putRes.json()
    expect(putJson.project.shots[0].focal_mm).toBe(35)

    // 5. 复制项目
    const dupRes = await fetch(`${baseUrl}/api/projects/${createdProj.id}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    })
    expect(dupRes.status).toBe(201)

    // 6. 写入并查询导出归档记录
    const expCreateRes = await fetch(`${baseUrl}/api/exports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        projectId: createdProj.id,
        exportType: 'prompt',
        fileName: 'cafe-prompt.json',
        payloadPreview: '{"shot":"CAM-01"}',
      }),
    })
    expect(expCreateRes.status).toBe(201)

    const expListRes = await fetch(`${baseUrl}/api/exports`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    })
    const expList = await expListRes.json()
    expect(expList.records.length).toBe(1)
    expect(expList.records[0].fileName).toBe('cafe-prompt.json')

    // 7. 用户 B 隔离验证：无权访问或删除用户 A 的项目
    const regBRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'director_b@zhijing3d.com',
        password: 'password123',
        nickname: '导演乙',
      }),
    })
    const { token: tokenB } = await regBRes.json()

    const forbiddenGet = await fetch(`${baseUrl}/api/projects/${createdProj.id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    })
    expect(forbiddenGet.status).toBe(404)

    // 8. 用户 A 删除项目，级联清理导出记录
    const delRes = await fetch(`${baseUrl}/api/projects/${createdProj.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    })
    expect(delRes.status).toBe(200)

    const expAfterDelete = await (
      await fetch(`${baseUrl}/api/exports`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      })
    ).json()
    expect(expAfterDelete.records.length).toBe(0)
  })
})
