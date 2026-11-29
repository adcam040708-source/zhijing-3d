/**
 * 导出归档记录路由：保存和查询 JSON / JSON Prompt / PNG 截图导出历史
 */
import { Router } from 'express'
import { generateUid } from '../db.mjs'

const ALLOWED_TYPES = new Set(['json', 'prompt', 'png'])

export function createExportRoutes(db, requireAuth) {
  const router = Router()
  router.use(requireAuth)

  router.get('/', (req, res) => {
    const rows = db
      .prepare(`
        SELECT e.id, e.project_id, e.export_type, e.file_name,
               e.camera_count, e.actor_count, e.payload_preview, e.created_at,
               p.title AS project_title
        FROM export_records e
        LEFT JOIN projects p ON e.project_id = p.id
        WHERE e.user_id = ?
        ORDER BY e.created_at DESC
        LIMIT 100
      `)
      .all(req.user.id)

    res.json({
      records: rows.map(r => ({
        id: r.id,
        projectId: r.project_id,
        projectTitle: r.project_title || '已删除项目',
        exportType: r.export_type,
        fileName: r.file_name,
        cameraCount: r.camera_count,
        actorCount: r.actor_count,
        payloadPreview: r.payload_preview,
        createdAt: r.created_at,
      })),
    })
  })

  router.post('/', (req, res) => {
    const projectId = String(req.body?.projectId || '').trim()
    const exportType = String(req.body?.exportType || '').trim()
    const fileName = String(req.body?.fileName || '').trim().slice(0, 120)
    const payloadPreview = String(req.body?.payloadPreview || '').slice(0, 600)

    if (!ALLOWED_TYPES.has(exportType)) {
      return res.status(400).json({ error: '不支持的导出类型' })
    }

    const project = db
      .prepare('SELECT id, title, camera_count, actor_count FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id)

    if (!project) {
      return res.status(404).json({ error: '所属项目不存在或无访问权限' })
    }

    const id = generateUid('exp')
    const now = new Date().toISOString()
    const finalName = fileName || `${project.title}-${exportType}.${exportType === 'png' ? 'png' : 'json'}`

    db.prepare(`
      INSERT INTO export_records (
        id, project_id, user_id, export_type, file_name,
        camera_count, actor_count, payload_preview, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      project.id,
      req.user.id,
      exportType,
      finalName,
      project.camera_count,
      project.actor_count,
      payloadPreview,
      now
    )

    res.status(201).json({
      record: {
        id,
        projectId: project.id,
        projectTitle: project.title,
        exportType,
        fileName: finalName,
        cameraCount: project.camera_count,
        actorCount: project.actor_count,
        payloadPreview,
        createdAt: now,
      },
    })
  })

  router.delete('/:id', (req, res) => {
    const result = db
      .prepare('DELETE FROM export_records WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id)

    if (result.changes === 0) {
      return res.status(404).json({ error: '导出记录不存在或无访问权限' })
    }
    res.json({ deleted: true, id: req.params.id })
  })

  return router
}
