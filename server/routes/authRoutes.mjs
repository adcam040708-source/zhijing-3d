/**
 * 用户系统路由：注册、登录、当前用户信息与个人资料更新
 */
import { Router } from 'express'
import { hashPassword, verifyPassword, signToken } from '../auth.mjs'
import { generateUid, syncProjectShots } from '../db.mjs'
import { SEED_TEMPLATES } from '../seedData.mjs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function createAuthRoutes(db, requireAuth) {
  const router = Router()

  router.post('/register', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    const nickname = String(req.body?.nickname || '').trim()

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: '请输入有效的电子邮箱地址' })
    }
    if (password.length < 6) {
      return res.status(400).json({ error: '密码长度至少为 6 位' })
    }
    if (!nickname || nickname.length > 40) {
      return res.status(400).json({ error: '请输入 1-40 个字符的昵称' })
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
    if (exists) {
      return res.status(409).json({ error: '该邮箱已注册，请直接登录' })
    }

    const now = new Date().toISOString()
    const userId = generateUid('usr')
    const passwordHash = hashPassword(password)

    db.exec('BEGIN')
    try {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, nickname, bio, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(userId, email, passwordHash, nickname, '影视分镜创作者', now, now)

      // 为新用户自动初始化 1 个入门示例分镜项目
      const starterTpl = SEED_TEMPLATES[0]
      const tplRow = db.prepare('SELECT id FROM templates WHERE slug = ?').get(starterTpl.slug)
      const projectId = generateUid('prj')
      const starterData = structuredClone(starterTpl.projectData)

      db.prepare(`
        INSERT INTO projects (
          id, user_id, template_id, title, description, scene_template,
          camera_count, actor_count, duration, thumbnail, project_data_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        projectId,
        userId,
        tplRow?.id || null,
        '我的第一个分镜预演项目',
        '系统自动初始化的咖啡馆双机位示例工程，可直接打开体验或修改保存。',
        starterData.scene.template,
        starterData.cameras.length,
        starterData.actors.length,
        starterData.timeline.duration,
        '',
        JSON.stringify(starterData),
        now,
        now
      )
      syncProjectShots(db, projectId, starterData)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      return res.status(500).json({ error: '注册失败: ' + err.message })
    }

    const user = db
      .prepare('SELECT id, email, nickname, bio, created_at, updated_at FROM users WHERE id = ?')
      .get(userId)
    const token = signToken({ userId: user.id, email: user.email })
    res.status(201).json({ token, user })
  })

  router.post('/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    if (!email || !password) {
      return res.status(400).json({ error: '请输入邮箱和密码' })
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: '邮箱或密码不正确' })
    }

    const token = signToken({ userId: row.id, email: row.email })
    const user = {
      id: row.id,
      email: row.email,
      nickname: row.nickname,
      bio: row.bio,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
    res.json({ token, user })
  })

  router.get('/me', requireAuth, (req, res) => {
    const stats = db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM projects WHERE user_id = ?) AS projectCount,
          (SELECT COUNT(*) FROM export_records WHERE user_id = ?) AS exportCount
      `)
      .get(req.user.id, req.user.id)

    res.json({
      user: req.user,
      stats: {
        projectCount: Number(stats?.projectCount ?? 0),
        exportCount: Number(stats?.exportCount ?? 0),
      },
    })
  })

  router.put('/profile', requireAuth, (req, res) => {
    const nickname = String(req.body?.nickname || '').trim()
    const bio = String(req.body?.bio || '').trim().slice(0, 200)

    if (!nickname || nickname.length > 40) {
      return res.status(400).json({ error: '昵称长度需在 1-40 个字符之间' })
    }

    const now = new Date().toISOString()
    db.prepare('UPDATE users SET nickname = ?, bio = ?, updated_at = ? WHERE id = ?').run(
      nickname,
      bio,
      now,
      req.user.id
    )

    const user = db
      .prepare('SELECT id, email, nickname, bio, created_at, updated_at FROM users WHERE id = ?')
      .get(req.user.id)
    res.json({ user })
  })

  return router
}
