/**
 * 场景与运镜模板广场路由：分类检索与基于模板一键创建项目
 */
import { Router } from 'express'
import { generateUid, syncProjectShots } from '../db.mjs'

export function createTemplateRoutes(db, requireAuth) {
  const router = Router()

  router.get('/', (req, res) => {
    const category = String(req.query.category || '').trim()
    const q = String(req.query.q || '').trim()

    let sql = 'SELECT id, slug, name, category, scene_template, description, highlights_json, use_count, project_data_json, created_at FROM templates WHERE 1=1'
    const params = []

    if (category && category !== 'all') {
      sql += ' AND category = ?'
      params.push(category)
    }
    if (q) {
      sql += ' AND (name LIKE ? OR description LIKE ?)'
      params.push(`%${q}%`, `%${q}%`)
    }
    sql += ' ORDER BY use_count DESC, created_at ASC'

    const rows = db.prepare(sql).all(...params)
    const templates = rows.map(row => {
      let data = {}
      try {
        data = JSON.parse(row.project_data_json)
      } catch {
        data = {}
      }
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        category: row.category,
        sceneTemplate: row.scene_template,
        description: row.description,
        highlights: JSON.parse(row.highlights_json || '[]'),
        useCount: row.use_count,
        cameraCount: Array.isArray(data.cameras) ? data.cameras.length : 0,
        actorCount: Array.isArray(data.actors) ? data.actors.length : 0,
        duration: Number(data.timeline?.duration ?? 15),
      }
    })

    res.json({ templates })
  })

  router.post('/:id/use', requireAuth, (req, res) => {
    const tpl = db.prepare('SELECT * FROM templates WHERE id = ? OR slug = ?').get(req.params.id, req.params.id)
    if (!tpl) {
      return res.status(404).json({ error: '模板不存在' })
    }

    const customTitle = String(req.body?.title || '').trim()
    const projectData = JSON.parse(tpl.project_data_json)
    const now = new Date().toISOString()
    const projectId = generateUid('prj')
    const title = customTitle || `${tpl.name} · 副本`

    db.exec('BEGIN')
    try {
      db.prepare('UPDATE templates SET use_count = use_count + 1 WHERE id = ?').run(tpl.id)
      db.prepare(`
        INSERT INTO projects (
          id, user_id, template_id, title, description, scene_template,
          camera_count, actor_count, duration, thumbnail, project_data_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        projectId,
        req.user.id,
        tpl.id,
        title,
        tpl.description,
        tpl.scene_template,
        Array.isArray(projectData.cameras) ? projectData.cameras.length : 0,
        Array.isArray(projectData.actors) ? projectData.actors.length : 0,
        Number(projectData.timeline?.duration ?? 20),
        '',
        tpl.project_data_json,
        now,
        now
      )
      syncProjectShots(db, projectId, projectData)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      return res.status(500).json({ error: '基于模板创建项目失败: ' + err.message })
    }

    const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId)
    res.status(201).json({
      project: {
        id: created.id,
        title: created.title,
        description: created.description,
        sceneTemplate: created.scene_template,
        cameraCount: created.camera_count,
        actorCount: created.actor_count,
        duration: created.duration,
        thumbnail: created.thumbnail,
        createdAt: created.created_at,
        updatedAt: created.updated_at,
        projectData,
      },
    })
  })

  return router
}
