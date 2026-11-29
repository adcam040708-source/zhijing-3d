/**
 * 智镜 3D — 后端 Express 应用入口
 * 提供 RESTful API 与生产环境静态资源托管
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createDatabase } from './db.mjs'
import { createAuthMiddleware } from './auth.mjs'
import { createAuthRoutes } from './routes/authRoutes.mjs'
import { createTemplateRoutes } from './routes/templateRoutes.mjs'
import { createProjectRoutes } from './routes/projectRoutes.mjs'
import { createExportRoutes } from './routes/exportRoutes.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')

export function createApp(dbPath) {
  const db = createDatabase(dbPath)
  const requireAuth = createAuthMiddleware(db)
  const app = express()

  app.use(express.json({ limit: '5mb' }))

  // 健康检查与首页平台统计接口
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'zhijing-3d-server', timestamp: new Date().toISOString() })
  })

  app.get('/api/stats', (_req, res) => {
    const row = db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM templates) AS templateCount,
          (SELECT COUNT(*) FROM projects) AS projectCount,
          (SELECT COUNT(*) FROM project_shots) AS shotCount,
          (SELECT COUNT(*) FROM users) AS userCount
      `)
      .get()
    res.json({
      templateCount: Number(row?.templateCount ?? 0),
      projectCount: Number(row?.projectCount ?? 0),
      shotCount: Number(row?.shotCount ?? 0),
      userCount: Number(row?.userCount ?? 0),
    })
  })

  // 业务 API 路由
  app.use('/api/auth', createAuthRoutes(db, requireAuth))
  app.use('/api/templates', createTemplateRoutes(db, requireAuth))
  app.use('/api/projects', createProjectRoutes(db, requireAuth))
  app.use('/api/exports', createExportRoutes(db, requireAuth))

  // API 未命中兜底
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API 接口不存在' })
  })

  // 生产环境托管构建后的前端静态页面
  const distDir = path.join(ROOT_DIR, 'dist')
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir))
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  return { app, db }
}

// 直接运行脚本时启动 HTTP 服务
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMainModule) {
  const port = Number(process.env.PORT || 3001)
  const { app } = createApp()
  app.listen(port, '127.0.0.1', () => {
    console.log(`[智镜 3D 后端] 服务已启动: http://127.0.0.1:${port}`)
  })
}
