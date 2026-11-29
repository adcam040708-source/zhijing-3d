/**
 * 分镜项目管理路由：列表筛选、新建、详情读取、云端保存、复制与删除
 * 所有操作均严格校验 req.user.id 归属，保证多用户数据隔离
 */
import { Router } from 'express'
import { generateUid, syncProjectShots } from '../db.mjs'
import { SEED_TEMPLATES } from '../seedData.mjs'

function buildDefaultProject(sceneTemplate = 'studio') {
  const matched = SEED_TEMPLATES.find(t => t.sceneTemplate === sceneTemplate)
  if (matched) {
    return structuredClone(matched.projectData)
  }
  const blank = SEED_TEMPLATES.find(t => t.sceneTemplate === 'empty')
  return structuredClone(blank.projectData)
}

export function createProjectRoutes(db, requireAuth) {
  const router = Router()
  router.use(requireAuth)

  // 查询当前用户的分镜项目列表（含镜头焦距摘要）
  router.get('/', (req, res) => {
    const q = String(req.query.q || '').trim()
    const scene = String(req.query.scene || '').trim()
    const sort = String(req.query.sort || 'updated').trim()

    let sql = `
      SELECT id, user_id, template_id, title, description, scene_template,
             camera_count, actor_count, duration, thumbnail, created_at, updated_at
      FROM projects
      WHERE user_id = ?
    `
    const params = [req.user.id]

    if (q) {
      sql += ' AND (title LIKE ? OR description LIKE ?)'
      params.push(`%${q}%`, `%${q}%`)
    }
    if (scene && scene !== 'all') {
      sql += ' AND scene_template = ?'
      params.push(scene)
    }

    if (sort === 'created') {
      sql += ' ORDER BY created_at DESC'
    } else if (sort === 'cameras') {
      sql += ' ORDER BY camera_count DESC, updated_at DESC'
    } else {
      sql += ' ORDER BY updated_at DESC'
    }

    const rows = db.prepare(sql).all(...params)
    const getShots = db.prepare(
      'SELECT id, cam_uid, name, focal_mm, fstop, movement_type FROM project_shots WHERE project_id = ? ORDER BY sort_order ASC'
    )

    const projects = rows.map(r => ({
      id: r.id,
      templateId: r.template_id,
      title: r.title,
      description: r.description,
      sceneTemplate: r.scene_template,
      cameraCount: r.camera_count,
      actorCount: r.actor_count,
      duration: r.duration,
      thumbnail: r.thumbnail,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      shots: getShots.all(r.id).map(s => ({
        id: s.id,
        camUid: s.cam_uid,
        name: s.name,
        focalMm: s.focal_mm,
        fstop: s.fstop,
        movementType: s.movement_type,
      })),
    }))

    res.json({ projects })
  })

  // 新建分镜项目
  router.post('/', (req, res) => {
    const title = String(req.body?.title || '').trim() || '未命名分镜项目'
    const description = String(req.body?.description || '').trim().slice(0, 300)
    const sceneTemplate = String(req.body?.sceneTemplate || 'empty').trim()
    const customData = req.body?.projectData

    const projectData =
      customData && typeof customData === 'object'
        ? customData
        : buildDefaultProject(sceneTemplate)

    const projectId = generateUid('prj')
    const now = new Date().toISOString()

    db.exec('BEGIN')
    try {
      db.prepare(`
        INSERT INTO projects (
          id, user_id, template_id, title, description, scene_template,
          camera_count, actor_count, duration, thumbnail, project_data_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        projectId,
        req.user.id,
        null,
        title.slice(0, 80),
        description,
        projectData.scene?.template || sceneTemplate,
        Array.isArray(projectData.cameras) ? projectData.cameras.length : 0,
        Array.isArray(projectData.actors) ? projectData.actors.length : 0,
        Number(projectData.timeline?.duration ?? 20),
        '',
        JSON.stringify(projectData),
        now,
        now
      )
      syncProjectShots(db, projectId, projectData)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      return res.status(500).json({ error: '创建项目失败: ' + err.message })
    }

    res.status(201).json({
      project: {
        id: projectId,
        title: title.slice(0, 80),
        description,
        sceneTemplate: projectData.scene?.template || sceneTemplate,
        cameraCount: Array.isArray(projectData.cameras) ? projectData.cameras.length : 0,
        actorCount: Array.isArray(projectData.actors) ? projectData.actors.length : 0,
        duration: Number(projectData.timeline?.duration ?? 20),
        thumbnail: '',
        createdAt: now,
        updatedAt: now,
        projectData,
      },
    })
  })

  // 获取单个项目完整 JSON 数据与镜头明细
  router.get('/:id', (req, res) => {
    const row = db
      .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id)

    if (!row) {
      return res.status(404).json({ error: '分镜项目不存在或无访问权限' })
    }

    const shots = db
      .prepare('SELECT * FROM project_shots WHERE project_id = ? ORDER BY sort_order ASC')
      .all(row.id)

    res.json({
      project: {
        id: row.id,
        templateId: row.template_id,
        title: row.title,
        description: row.description,
        sceneTemplate: row.scene_template,
        cameraCount: row.camera_count,
        actorCount: row.actor_count,
        duration: row.duration,
        thumbnail: row.thumbnail,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        projectData: JSON.parse(row.project_data_json),
        shots,
      },
    })
  })

  // 云端保存项目（支持局部更新 title/description 或完整更新 projectData + 缩略图）
  router.put('/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id)

    if (!existing) {
      return res.status(404).json({ error: '分镜项目不存在或无访问权限' })
    }

    const nextTitle =
      req.body?.title !== undefined
        ? String(req.body.title).trim().slice(0, 80) || existing.title
        : existing.title
    const nextDescription =
      req.body?.description !== undefined
        ? String(req.body.description).trim().slice(0, 300)
        : existing.description
    const nextThumbnail =
      typeof req.body?.thumbnail === 'string' && req.body.thumbnail.length <= 2_000_000
        ? req.body.thumbnail
        : existing.thumbnail

    const hasNewData = req.body?.projectData && typeof req.body.projectData === 'object'
    const nextData = hasNewData ? req.body.projectData : JSON.parse(existing.project_data_json)

    const sceneTemplate = String(nextData.scene?.template || existing.scene_template || 'empty')
    const cameraCount = Array.isArray(nextData.cameras) ? nextData.cameras.length : 0
    const actorCount = Array.isArray(nextData.actors) ? nextData.actors.length : 0
    const duration = Number(nextData.timeline?.duration ?? existing.duration ?? 20)
    const now = new Date().toISOString()

    db.exec('BEGIN')
    try {
      db.prepare(`
        UPDATE projects
        SET title = ?, description = ?, scene_template = ?,
            camera_count = ?, actor_count = ?, duration = ?,
            thumbnail = ?, project_data_json = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).run(
        nextTitle,
        nextDescription,
        sceneTemplate,
        cameraCount,
        actorCount,
        duration,
        nextThumbnail,
        JSON.stringify(nextData),
        now,
        existing.id,
        req.user.id
      )
      if (hasNewData) {
        syncProjectShots(db, existing.id, nextData)
      }
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      return res.status(500).json({ error: '保存项目失败: ' + err.message })
    }

    const shots = db
      .prepare('SELECT id, cam_uid, name, focal_mm, fstop, movement_type FROM project_shots WHERE project_id = ? ORDER BY sort_order ASC')
      .all(existing.id)

    res.json({
      project: {
        id: existing.id,
        title: nextTitle,
        description: nextDescription,
        sceneTemplate,
        cameraCount,
        actorCount,
        duration,
        thumbnail: nextThumbnail,
        createdAt: existing.created_at,
        updatedAt: now,
        projectData: nextData,
        shots,
      },
    })
  })

  // 复制项目
  router.post('/:id/duplicate', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id)

    if (!existing) {
      return res.status(404).json({ error: '分镜项目不存在或无访问权限' })
    }

    const newId = generateUid('prj')
    const now = new Date().toISOString()
    const newTitle = `${existing.title} (副本)`.slice(0, 80)
    const data = JSON.parse(existing.project_data_json)

    db.exec('BEGIN')
    try {
      db.prepare(`
        INSERT INTO projects (
          id, user_id, template_id, title, description, scene_template,
          camera_count, actor_count, duration, thumbnail, project_data_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId,
        req.user.id,
        existing.template_id,
        newTitle,
        existing.description,
        existing.scene_template,
        existing.camera_count,
        existing.actor_count,
        existing.duration,
        existing.thumbnail,
        existing.project_data_json,
        now,
        now
      )
      syncProjectShots(db, newId, data)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      return res.status(500).json({ error: '复制项目失败: ' + err.message })
    }

    res.status(201).json({
      project: {
        id: newId,
        title: newTitle,
        description: existing.description,
        sceneTemplate: existing.scene_template,
        cameraCount: existing.camera_count,
        actorCount: existing.actor_count,
        duration: existing.duration,
        thumbnail: existing.thumbnail,
        createdAt: now,
        updatedAt: now,
      },
    })
  })

  // 删除项目（外键自动级联清理 project_shots 与 export_records）
  router.delete('/:id', (req, res) => {
    const result = db
      .prepare('DELETE FROM projects WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id)

    if (result.changes === 0) {
      return res.status(404).json({ error: '分镜项目不存在或无访问权限' })
    }
    res.json({ deleted: true, id: req.params.id })
  })

  return router
}
