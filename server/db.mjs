/**
 * SQLite 数据库初始化、5 张关系数据表建模与默认种子数据注入
 * 使用 Node 24 内置 node:sqlite，零原生编译依赖
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { hashPassword } from './auth.mjs'
import { SEED_TEMPLATES } from './seedData.mjs'

export function generateUid(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}

/**
 * 同步项目镜头明细表 project_shots（每次新建/保存项目时在事务内执行）
 */
export function syncProjectShots(db, projectId, projectData) {
  db.prepare('DELETE FROM project_shots WHERE project_id = ?').run(projectId)
  const cameras = Array.isArray(projectData?.cameras) ? projectData.cameras : []
  const insertShot = db.prepare(`
    INSERT INTO project_shots (
      id, project_id, cam_uid, name, focal_mm, fstop, focus_dist, fov_deg,
      pos_x, pos_y, pos_z, movement_type, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  cameras.forEach((cam, index) => {
    insertShot.run(
      generateUid('shot'),
      projectId,
      String(cam.id || `cam_${index + 1}`),
      String(cam.name || `CAM-${index + 1}`),
      Number(cam.focal ?? 50),
      Number(cam.fstop ?? 2.8),
      Number(cam.focusDist ?? 4),
      Number(cam.fov ?? 27),
      Number(cam.position?.x ?? 0),
      Number(cam.position?.y ?? 1.6),
      Number(cam.position?.z ?? 4),
      cam.movement?.type ? String(cam.movement.type) : 'static',
      index
    )
  })
}

export function createDatabase(dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'server/data/zhijing3d.sqlite')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  }

  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA foreign_keys = ON;')

  // 5 张核心关系数据表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      nickname TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      scene_template TEXT NOT NULL,
      description TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      project_data_json TEXT NOT NULL,
      use_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      template_id TEXT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      scene_template TEXT NOT NULL DEFAULT 'empty',
      camera_count INTEGER NOT NULL DEFAULT 0,
      actor_count INTEGER NOT NULL DEFAULT 0,
      duration REAL NOT NULL DEFAULT 20,
      thumbnail TEXT NOT NULL DEFAULT '',
      project_data_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS project_shots (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      cam_uid TEXT NOT NULL,
      name TEXT NOT NULL,
      focal_mm REAL NOT NULL,
      fstop REAL NOT NULL,
      focus_dist REAL NOT NULL,
      fov_deg REAL NOT NULL,
      pos_x REAL NOT NULL,
      pos_y REAL NOT NULL,
      pos_z REAL NOT NULL,
      movement_type TEXT NOT NULL DEFAULT 'static',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS export_records (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      export_type TEXT NOT NULL,
      file_name TEXT NOT NULL,
      camera_count INTEGER NOT NULL DEFAULT 0,
      actor_count INTEGER NOT NULL DEFAULT 0,
      payload_preview TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_projects_user_updated ON projects(user_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_shots_project ON project_shots(project_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_exports_user_created ON export_records(user_id, created_at DESC);
  `)

  seedInitialData(db)
  return db
}

function seedInitialData(db) {
  const now = new Date().toISOString()

  // 1. 幂等写入 6 套场景与运镜模板
  const findTpl = db.prepare('SELECT id FROM templates WHERE slug = ?')
  const insertTpl = db.prepare(`
    INSERT INTO templates (
      id, slug, name, category, scene_template, description,
      highlights_json, project_data_json, use_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const templateIdsBySlug = {}
  for (const tpl of SEED_TEMPLATES) {
    const existing = findTpl.get(tpl.slug)
    if (existing) {
      templateIdsBySlug[tpl.slug] = existing.id
    } else {
      const id = generateUid('tpl')
      templateIdsBySlug[tpl.slug] = id
      insertTpl.run(
        id,
        tpl.slug,
        tpl.name,
        tpl.category,
        tpl.sceneTemplate,
        tpl.description,
        JSON.stringify(tpl.highlights),
        JSON.stringify(tpl.projectData),
        12,
        now
      )
    }
  }

  // 2. 幂等写入演示用户与 2 个示例工程
  const demoEmail = 'demo@zhijing3d.com'
  const existingDemo = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail)
  if (!existingDemo) {
    const demoUserId = generateUid('usr')
    db.prepare(`
      INSERT INTO users (id, email, password_hash, nickname, bio, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      demoUserId,
      demoEmail,
      hashPassword('123456'),
      '示范导演',
      '数字媒体技术专业毕业设计演示账号，内置多套影视机位与运镜预演项目。',
      now,
      now
    )

    const demoSamples = [
      {
        title: '短片第一场：咖啡馆重逢正反打',
        description: '基于 50mm 主镜与 85mm 过肩特写设计的双人对话分镜预演。',
        tplSlug: 'cafe-dialogue-over-shoulder',
      },
      {
        title: '城市追逐戏预演方案 B',
        description: '包含 24mm 低角度跟拍轨道与高位俯瞰建立镜头，测试奔跑路径节奏。',
        tplSlug: 'street-tracking-chase',
      },
    ]

    const insertProj = db.prepare(`
      INSERT INTO projects (
        id, user_id, template_id, title, description, scene_template,
        camera_count, actor_count, duration, thumbnail, project_data_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    let firstProjId = null
    for (const sample of demoSamples) {
      const tpl = SEED_TEMPLATES.find(t => t.slug === sample.tplSlug)
      const projId = generateUid('prj')
      if (!firstProjId) firstProjId = projId
      const pData = structuredClone(tpl.projectData)
      insertProj.run(
        projId,
        demoUserId,
        templateIdsBySlug[sample.tplSlug] || null,
        sample.title,
        sample.description,
        pData.scene?.template || 'empty',
        pData.cameras.length,
        pData.actors.length,
        pData.timeline?.duration ?? 20,
        '',
        JSON.stringify(pData),
        now,
        now
      )
      syncProjectShots(db, projId, pData)
    }

    if (firstProjId) {
      db.prepare(`
        INSERT INTO export_records (
          id, project_id, user_id, export_type, file_name, camera_count, actor_count, payload_preview, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        generateUid('exp'),
        firstProjId,
        demoUserId,
        'prompt',
        'cafe-dialogue-prompt-sample.json',
        2,
        2,
        '{"scene":"cafe","shots":[{"shot":"CAM-01 主景正打","focalMm":50,"movement":"push"},{"shot":"CAM-02 过肩特写","focalMm":85}]}',
        now
      )
    }
  }
}
