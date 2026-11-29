import React, { useCallback, useEffect, useState } from 'react'
import {
  api,
  type ExportRecordItem,
  type ProjectSummary,
  type UserProfile,
} from '../services/api'
import { ModalDialog } from '../components/ModalDialog'

interface ProjectsPageProps {
  user: UserProfile | null
  onNavigate: (path: string) => void
  onOpenAuth: (tab?: 'login' | 'register') => void
  onNotify: (msg: string) => void
}

const SCENE_NAMES: Record<string, string> = {
  studio: '摄影棚',
  living_room: '室内客厅',
  street: '城市街道',
  cafe: '咖啡馆',
  empty: '空白舞台',
}

const EXPORT_TYPE_LABELS: Record<string, string> = {
  json: '工程 JSON',
  prompt: 'AI Prompt',
  png: '视口 PNG',
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  user,
  onNavigate,
  onOpenAuth,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'projects' | 'exports'>('projects')
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [exportsList, setExportsList] = useState<ExportRecordItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // 筛选与排序
  const [query, setQuery] = useState('')
  const [sceneFilter, setSceneFilter] = useState('all')
  const [sortBy, setSortBy] = useState('updated')

  // 新建弹窗
  const [createOpen, setCreateOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newScene, setNewScene] = useState('studio')
  const [creating, setCreating] = useState(false)

  // 重命名弹窗
  const [renameTarget, setRenameTarget] = useState<ProjectSummary | null>(null)
  const [renameTitle, setRenameTitle] = useState('')
  const [renameDesc, setRenameDesc] = useState('')

  // 删除确认弹窗
  const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null)

  const loadData = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const [pRes, eRes] = await Promise.all([
        api.listProjects({ q: query.trim(), scene: sceneFilter, sort: sortBy }),
        api.listExports(),
      ])
      setProjects(pRes.projects)
      setExportsList(eRes.records)
    } catch (err) {
      setError(err instanceof Error ? err.message : '数据加载失败')
    } finally {
      setLoading(false)
    }
  }, [user, query, sceneFilter, sortBy])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (!user) {
    return (
      <main className="zj-section">
        <div className="zj-container">
          <div className="zj-card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center', padding: 36 }}>
            <h1 style={{ marginTop: 0, fontSize: 22 }}>登录后管理你的云端分镜工程</h1>
            <p style={{ marginBottom: 20 }}>
              智镜 3D 为每位创作者提供独立的云端项目空间、镜头参数明细存储以及导出归档记录。
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              <button type="button" className="zj-btn zj-btn-primary" onClick={() => onOpenAuth('login')}>
                立即登录 / 体验演示账号
              </button>
              <button type="button" className="zj-btn" onClick={() => onOpenAuth('register')}>
                注册新账号
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await api.createProject({
        title: newTitle.trim() || '未命名分镜项目',
        description: newDesc.trim(),
        sceneTemplate: newScene,
      })
      setCreateOpen(false)
      setNewTitle('')
      setNewDesc('')
      onNotify('分镜项目创建成功，正在进入 3D 工作台')
      onNavigate(`/studio/${res.project.id}`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '创建失败')
    } finally {
      setCreating(false)
    }
  }

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!renameTarget) return
    try {
      await api.updateProject(renameTarget.id, {
        title: renameTitle.trim(),
        description: renameDesc.trim(),
      })
      setRenameTarget(null)
      onNotify('项目信息已更新')
      loadData()
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '更新失败')
    }
  }

  const handleDuplicate = async (id: string) => {
    try {
      await api.duplicateProject(id)
      onNotify('已复制生成新副本')
      loadData()
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '复制失败')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteProject(deleteTarget.id)
      setDeleteTarget(null)
      onNotify('项目已删除')
      loadData()
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败')
    }
  }

  const handleDeleteExport = async (id: string) => {
    try {
      await api.deleteExport(id)
      setExportsList(prev => prev.filter(r => r.id !== id))
      onNotify('导出记录已移除')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '操作失败')
    }
  }

  return (
    <main className="zj-section">
      <div className="zj-container">
        <div className="zj-section-head">
          <div>
            <h1 className="zj-section-title" style={{ fontSize: 28 }}>
              我的项目与数据管理中心
            </h1>
            <p className="zj-section-sub">
              创作者：{user.nickname}（{user.email}） · 共 {projects.length} 个分镜工程，{exportsList.length} 条导出归档
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="zj-btn" onClick={() => onNavigate('/templates')}>
              从模板库创建
            </button>
            <button type="button" className="zj-btn zj-btn-primary" onClick={() => setCreateOpen(true)}>
              + 新建空白项目
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <button
            type="button"
            className={`zj-pill ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('projects')}
          >
            我的分镜项目 ({projects.length})
          </button>
          <button
            type="button"
            className={`zj-pill ${activeTab === 'exports' ? 'active' : ''}`}
            onClick={() => setActiveTab('exports')}
          >
            导出归档记录 ({exportsList.length})
          </button>
        </div>

        {error && (
          <div className="zj-error-box" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {activeTab === 'projects' ? (
          <>
            <div className="zj-filter-bar">
              <input
                type="search"
                aria-label="搜索分镜项目"
                placeholder="搜索项目标题或描述..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                style={{ width: 260, maxWidth: '100%' }}
              />

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <select
                  aria-label="按场景筛选"
                  value={sceneFilter}
                  onChange={e => setSceneFilter(e.target.value)}
                >
                  <option value="all">全部场景类型</option>
                  <option value="cafe">咖啡馆</option>
                  <option value="studio">摄影棚</option>
                  <option value="street">城市街道</option>
                  <option value="living_room">室内客厅</option>
                  <option value="empty">空白舞台</option>
                </select>

                <select
                  aria-label="排序方式"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                >
                  <option value="updated">按最近修改排序</option>
                  <option value="created">按创建时间排序</option>
                  <option value="cameras">按机位数量排序</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="zj-card">正在同步云端项目列表...</div>
            ) : projects.length === 0 ? (
              <div className="zj-card">
                暂无符合条件的分镜项目。你可以点击右上角“+ 新建空白项目”或前往“模板广场”一键生成。
              </div>
            ) : (
              <div className="zj-grid-3">
                {projects.map(proj => (
                  <article key={proj.id} className="zj-card zj-project-card">
                    <div className="zj-project-thumb">
                      {proj.thumbnail ? (
                        <img src={proj.thumbnail} alt={`${proj.title} 视口缩略图`} />
                      ) : (
                        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          <div style={{ fontSize: 28, marginBottom: 4 }}>🎥</div>
                          <div style={{ fontSize: 12 }}>
                            {SCENE_NAMES[proj.sceneTemplate] || proj.sceneTemplate} · 3D 预演场景
                          </div>
                        </div>
                      )}
                      <span className="zj-project-scene-badge">
                        {SCENE_NAMES[proj.sceneTemplate] || proj.sceneTemplate}
                      </span>
                    </div>

                    <div className="zj-project-body">
                      <h2 className="zj-project-title">{proj.title}</h2>
                      <p style={{ minHeight: 38 }}>{proj.description || '暂无项目备注说明'}</p>

                      <div className="zj-project-meta">
                        <span>📷 {proj.cameraCount} 机位</span>
                        <span>🧍 {proj.actorCount} 角色</span>
                        <span>⏱ {proj.duration}s</span>
                        <span>更新于 {new Date(proj.updatedAt).toLocaleDateString('zh-CN')}</span>
                      </div>

                      {proj.shots && proj.shots.length > 0 && (
                        <div className="zj-shot-chips">
                          {proj.shots.slice(0, 4).map(shot => (
                            <span key={shot.id} className="zj-tag">
                              {shot.name} · {shot.focalMm}mm
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="zj-project-actions">
                        <button
                          type="button"
                          className="zj-btn zj-btn-primary zj-btn-sm"
                          onClick={() => onNavigate(`/studio/${proj.id}`)}
                        >
                          进入 3D 工作台
                        </button>
                        <button
                          type="button"
                          className="zj-btn zj-btn-sm"
                          onClick={() => {
                            setRenameTarget(proj)
                            setRenameTitle(proj.title)
                            setRenameDesc(proj.description)
                          }}
                        >
                          编辑信息
                        </button>
                        <button
                          type="button"
                          className="zj-btn zj-btn-sm"
                          onClick={() => handleDuplicate(proj.id)}
                        >
                          复制
                        </button>
                        <button
                          type="button"
                          className="zj-btn zj-btn-danger zj-btn-sm"
                          onClick={() => setDeleteTarget(proj)}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="zj-table-wrap">
            {exportsList.length === 0 ? (
              <div style={{ padding: 24, color: 'var(--text-secondary)' }}>
                暂无导出归档记录。进入任意 3D 工作台点击“导出”并下载文件后，记录将自动归档至此表。
              </div>
            ) : (
              <table className="zj-table">
                <thead>
                  <tr>
                    <th>导出文件名</th>
                    <th>所属项目</th>
                    <th>导出类型</th>
                    <th>机位/角色</th>
                    <th>内容摘要</th>
                    <th>导出时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {exportsList.map(rec => (
                    <tr key={rec.id}>
                      <td style={{ fontWeight: 500 }}>{rec.fileName}</td>
                      <td>{rec.projectTitle}</td>
                      <td>
                        <span className="zj-tag zj-tag-teal">
                          {EXPORT_TYPE_LABELS[rec.exportType] || rec.exportType}
                        </span>
                      </td>
                      <td>
                        {rec.cameraCount} 机位 / {rec.actorCount} 角色
                      </td>
                      <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                        {rec.payloadPreview || '-'}
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>
                        {new Date(rec.createdAt).toLocaleString('zh-CN')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="zj-btn zj-btn-danger zj-btn-sm"
                          onClick={() => handleDeleteExport(rec.id)}
                        >
                          移除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* 新建项目弹窗 */}
      <ModalDialog open={createOpen} title="新建分镜预演项目" onClose={() => setCreateOpen(false)}>
        <form className="zj-form" onSubmit={handleCreateSubmit}>
          <div className="zj-field">
            <label htmlFor="new-project-title">项目名称</label>
            <input
              id="new-project-title"
              type="text"
              placeholder="例如：毕业短片第三场天台对峙"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="zj-field">
            <label htmlFor="new-project-scene">初始三维场景</label>
            <select
              id="new-project-scene"
              value={newScene}
              onChange={e => setNewScene(e.target.value)}
            >
              <option value="studio">摄影棚（带基础背景与灯架）</option>
              <option value="cafe">咖啡馆（带桌椅与吧台）</option>
              <option value="living_room">室内客厅（带沙发与茶几）</option>
              <option value="street">城市街道（带建筑群与树木）</option>
              <option value="empty">空白舞台（仅地面与默认机位）</option>
            </select>
          </div>
          <div className="zj-field">
            <label htmlFor="new-project-desc">场次备注</label>
            <textarea
              id="new-project-desc"
              placeholder="简要记录镜头景别需求或人物走位..."
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zj-btn" onClick={() => setCreateOpen(false)}>
              取消
            </button>
            <button type="submit" className="zj-btn zj-btn-primary" disabled={creating}>
              {creating ? '创建中...' : '创建并进入工作台'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* 重命名与编辑弹窗 */}
      <ModalDialog
        open={Boolean(renameTarget)}
        title="编辑项目信息"
        onClose={() => setRenameTarget(null)}
      >
        <form className="zj-form" onSubmit={handleRenameSubmit}>
          <div className="zj-field">
            <label htmlFor="rename-title">项目名称</label>
            <input
              id="rename-title"
              type="text"
              value={renameTitle}
              onChange={e => setRenameTitle(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="zj-field">
            <label htmlFor="rename-desc">项目备注</label>
            <textarea
              id="rename-desc"
              value={renameDesc}
              onChange={e => setRenameDesc(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zj-btn" onClick={() => setRenameTarget(null)}>
              取消
            </button>
            <button type="submit" className="zj-btn zj-btn-primary">
              保存修改
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* 删除确认弹窗：焦点放在安全的取消按钮上 */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        title="确认删除分镜项目？"
        onClose={() => setDeleteTarget(null)}
      >
        <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
          即将永久删除项目 <strong>“{deleteTarget?.title}”</strong> 及其关联的镜头明细与导出记录，此操作不可恢复。
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button
            type="button"
            className="zj-btn"
            autoFocus
            onClick={() => setDeleteTarget(null)}
          >
            保留项目
          </button>
          <button type="button" className="zj-btn zj-btn-danger" onClick={handleDeleteConfirm}>
            确认删除
          </button>
        </div>
      </ModalDialog>
    </main>
  )
}
