import React, { useEffect, useState } from 'react'
import { api, type PlatformStats, type TemplateItem, type UserProfile } from '../services/api'

interface HomePageProps {
  user: UserProfile | null
  onNavigate: (path: string) => void
  onOpenAuth: (tab?: 'login' | 'register') => void
  onQuickUseTemplate: (templateId: string) => void
}

const FEATURES = [
  {
    icon: '📷',
    title: '真实光学参数模拟',
    desc: '支持 8–300mm 焦距、7 种电影传感器画幅与光圈调节，实时计算水平视场角（FOV）与景深范围（DOF）。',
  },
  {
    icon: '🎥',
    title: '多机位与画中画监看',
    desc: '在 3D 全局视角自由摆设多台摄影机，右上角实时取景器画中画（PiP）同步呈现选定机位成片构图。',
  },
  {
    icon: '🎬',
    title: 'K 帧运镜与角色调度',
    desc: '支持摄影机关键帧路径、幽灵虚影拾取、人物走位关键帧与时间轴实时播放预演，快速验证走位节奏。',
  },
  {
    icon: '🧩',
    title: '云端管理与结构化导出',
    desc: '项目数据与镜头明细持久化至关系型数据库，支持 3×3/5×5 分镜表、JSON Prompt 与高清 PNG 视口截图导出。',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: '选用预设或创建工程',
    desc: '登录创作者账号，从模板广场一键实例化咖啡馆、街道或摄影棚预演工程，或新建自定义场景。',
  },
  {
    step: '02',
    title: '三维摆位与光学调校',
    desc: '在五面板工作台放置角色与道具，拖拽三轴 Gizmo 控件调整机位，设定焦距、光圈并录制 K 帧路径。',
  },
  {
    step: '03',
    title: '时间轴预演与归档导出',
    desc: '播放时间轴验证构图与穿帮问题，保存至云端数据库，并导出结构化提示词或分镜视口图。',
  },
]

export const HomePage: React.FC<HomePageProps> = ({
  user,
  onNavigate,
  onOpenAuth,
  onQuickUseTemplate,
}) => {
  const [stats, setStats] = useState<PlatformStats>({
    templateCount: 6,
    projectCount: 2,
    shotCount: 4,
    userCount: 1,
  })
  const [featuredTemplates, setFeaturedTemplates] = useState<TemplateItem[]>([])

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {})
    api
      .listTemplates()
      .then(res => setFeaturedTemplates(res.templates.slice(0, 3)))
      .catch(() => {})
  }, [])

  return (
    <main>
      <section className="zj-hero">
        <div className="zj-container zj-hero-grid">
          <div>
            <div className="zj-badge">
              <span>Web3D 实时渲染</span>
              <span>·</span>
              <span>React + Three.js + SQLite 全栈平台</span>
            </div>
            <h1>
              用三维空间思维，
              <br />
              <span className="zj-hero-accent">在线预演每一帧电影机位</span>
            </h1>
            <p className="zj-hero-desc">
              智镜 3D 是面向影视创作者与数字媒体创作的在线分镜预演平台。集三维布景、真实摄影机光学计算、
              关键帧运镜轨迹、人物走位调度与云端工程管理于一体，让开拍前的构图与镜头语言验证触手可及。
            </p>
            <div className="zj-hero-cta">
              <button
                type="button"
                className="zj-btn zj-btn-primary"
                onClick={() => {
                  if (user) {
                    onNavigate('/projects')
                  } else {
                    onOpenAuth('login')
                  }
                }}
              >
                {user ? '打开我的项目工作台' : '登录 / 一键体验演示账号'}
              </button>
              <button
                type="button"
                className="zj-btn"
                onClick={() => onNavigate('/templates')}
              >
                浏览 3D 分镜模板广场
              </button>
              <button
                type="button"
                className="zj-btn"
                onClick={() => onNavigate('/guide')}
              >
                查看光学计算指南
              </button>
            </div>

            <div className="zj-stats-row">
              <div>
                <div className="zj-stat-num">{stats.templateCount}+</div>
                <div className="zj-stat-label">预设影视场景模板</div>
              </div>
              <div>
                <div className="zj-stat-num">{stats.projectCount}</div>
                <div className="zj-stat-label">云端分镜工程数</div>
              </div>
              <div>
                <div className="zj-stat-num">{stats.shotCount}</div>
                <div className="zj-stat-label">已入库机位镜头</div>
              </div>
            </div>
          </div>

          <div className="zj-workbench-preview" aria-label="五面板 3D 工作台布局示意图">
            <div className="zj-preview-bar">
              <div className="zj-preview-dots">
                <span />
                <span />
                <span />
              </div>
              <span>智镜 3D · 五面板交互工作台</span>
              <span className="zj-tag zj-tag-teal">60 FPS</span>
            </div>
            <div className="zj-preview-layout">
              <div className="zj-pv-panel">
                <div style={{ fontWeight: 600, color: '#fff', marginBottom: 6 }}>资源栏</div>
                <div>📷 机位列表</div>
                <div>📦 物体库</div>
                <div>🎬 场景模板</div>
                <div>🧍 角色调度</div>
              </div>
              <div className="zj-pv-viewport">
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, marginBottom: 4 }}>🎥 → 🧍</div>
                  <div style={{ fontSize: 12, color: '#d0d7f7', fontWeight: 600 }}>
                    Three.js 实时 3D 视口
                  </div>
                  <div style={{ fontSize: 11, color: '#8f9bc2' }}>
                    Gizmo 三轴操控 · 幽灵虚影 · 右键菜单
                  </div>
                </div>
                <div className="zj-pv-pip">PiP 实时取景</div>
              </div>
              <div className="zj-pv-panel">
                <div style={{ fontWeight: 600, color: '#fff', marginBottom: 6 }}>光学面板</div>
                <div>焦距 50mm</div>
                <div>光圈 f/2.8</div>
                <div>FOV 27.0°</div>
                <div>DOF 0.76m</div>
              </div>
              <div className="zj-pv-panel zj-pv-bottom">
                <span>▶ 00:04.5 / 00:15.0</span>
                <span>K 帧轨迹 · 3×3 分镜表 · 云端实时保存</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="zj-section">
        <div className="zj-container">
          <div className="zj-section-head">
            <div>
              <h2 className="zj-section-title">核心业务功能模块</h2>
              <p className="zj-section-sub">前后端协同架构，覆盖从前期预演到数据归档的完整闭环</p>
            </div>
          </div>
          <div className="zj-grid-4">
            {FEATURES.map(item => (
              <article key={item.title} className="zj-card">
                <div className="zj-card-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {featuredTemplates.length > 0 && (
        <section className="zj-section" style={{ paddingTop: 12 }}>
          <div className="zj-container">
            <div className="zj-section-head">
              <div>
                <h2 className="zj-section-title">精选场景与运镜模板</h2>
                <p className="zj-section-sub">基于标准电影镜头语言预置，点击即可创建个人工程</p>
              </div>
              <button type="button" className="zj-btn zj-btn-sm" onClick={() => onNavigate('/templates')}>
                查看全部模板 →
              </button>
            </div>
            <div className="zj-grid-3">
              {featuredTemplates.map(tpl => (
                <article key={tpl.id} className="zj-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="zj-tag">{tpl.sceneTemplate}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      已使用 {tpl.useCount} 次
                    </span>
                  </div>
                  <h3>{tpl.name}</h3>
                  <p style={{ flex: 1 }}>{tpl.description}</p>
                  <div className="zj-shot-chips">
                    {tpl.highlights.map(h => (
                      <span key={h} className="zj-tag zj-tag-teal">
                        {h}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="zj-btn zj-btn-primary zj-btn-sm"
                    onClick={() => onQuickUseTemplate(tpl.id)}
                  >
                    使用此模板创作
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="zj-section" style={{ paddingTop: 12 }}>
        <div className="zj-container">
          <div className="zj-section-head">
            <div>
              <h2 className="zj-section-title">三步完成三维分镜预演</h2>
              <p className="zj-section-sub">清晰的创作者工作流，大幅降低传统 3D 预演门槛</p>
            </div>
          </div>
          <div className="zj-grid-3">
            {WORKFLOW_STEPS.map(s => (
              <div key={s.step} className="zj-card">
                <div className="zj-tag zj-tag-amber" style={{ marginBottom: 12 }}>
                  STEP {s.step}
                </div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
