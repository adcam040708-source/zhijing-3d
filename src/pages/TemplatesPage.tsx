import React, { useEffect, useState } from 'react'
import { api, type TemplateItem } from '../services/api'

interface TemplatesPageProps {
  onUseTemplate: (templateId: string) => Promise<void>
}

const CATEGORIES = [
  { key: 'all', label: '全部模板' },
  { key: 'dialogue', label: '对话调度' },
  { key: 'commercial', label: '商业棚拍' },
  { key: 'street', label: '街景追拍' },
  { key: 'suspense', label: '悬疑运镜' },
  { key: 'basic', label: '空白基础' },
]

const SCENE_LABELS: Record<string, string> = {
  cafe: '咖啡馆',
  studio: '摄影棚',
  street: '城市街道',
  living_room: '室内客厅',
  empty: '空白舞台',
}

export const TemplatesPage: React.FC<TemplatesPageProps> = ({ onUseTemplate }) => {
  const [category, setCategory] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [templates, setTemplates] = useState<TemplateItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .listTemplates({ category, q: keyword.trim() })
      .then(res => {
        if (active) {
          setTemplates(res.templates)
          setError('')
        }
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : '加载模板失败')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [category, keyword])

  const handleUse = async (id: string) => {
    setBusyId(id)
    try {
      await onUseTemplate(id)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="zj-section">
      <div className="zj-container">
        <div className="zj-section-head">
          <div>
            <h1 className="zj-section-title" style={{ fontSize: 28 }}>
              场景与运镜模板广场
            </h1>
            <p className="zj-section-sub">
              选择影视常见场面调度模板，一键在云端实例化为你的可编辑 3D 分镜工程
            </p>
          </div>
        </div>

        <div className="zj-filter-bar">
          <div className="zj-pills" role="group" aria-label="模板分类筛选">
            {CATEGORIES.map(c => (
              <button
                key={c.key}
                type="button"
                className={`zj-pill ${category === c.key ? 'active' : ''}`}
                onClick={() => setCategory(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            aria-label="搜索模板"
            placeholder="搜索模板名称或运镜关键字..."
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            style={{ width: 260, maxWidth: '100%' }}
          />
        </div>

        {error && (
          <div className="zj-error-box" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="zj-card">正在加载模板列表...</div>
        ) : templates.length === 0 ? (
          <div className="zj-card">未找到匹配的场景模板，请尝试更换筛选条件。</div>
        ) : (
          <div className="zj-grid-3">
            {templates.map(tpl => (
              <article
                key={tpl.id}
                className="zj-card"
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="zj-tag">
                    {SCENE_LABELS[tpl.sceneTemplate] || tpl.sceneTemplate}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {tpl.cameraCount} 机位 · {tpl.actorCount} 角色 · {tpl.duration}s
                  </span>
                </div>

                <h2 style={{ margin: 0, fontSize: 17 }}>{tpl.name}</h2>
                <p style={{ flex: 1 }}>{tpl.description}</p>

                <div className="zj-shot-chips">
                  {tpl.highlights.map(tag => (
                    <span key={tag} className="zj-tag zj-tag-teal">
                      {tag}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    累计使用 {tpl.useCount} 次
                  </span>
                  <button
                    type="button"
                    className="zj-btn zj-btn-primary zj-btn-sm"
                    disabled={busyId === tpl.id}
                    onClick={() => handleUse(tpl.id)}
                  >
                    {busyId === tpl.id ? '创建中...' : '一键使用此模板'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
