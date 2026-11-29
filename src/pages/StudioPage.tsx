import React, { useCallback, useEffect, useRef, useState } from 'react'
import { api, type ProjectDetail } from '../services/api'
import { CameraPlanner, outputManager, type ExportLogEntry } from '../planner/components/CameraPlanner'
import { usePlannerStore } from '../planner/store/usePlannerStore'
import { ModalDialog } from '../components/ModalDialog'

interface StudioPageProps {
  projectId: string
  onNavigate: (path: string) => void
  onNotify: (msg: string) => void
}

async function makeCompressedThumbnail(): Promise<string> {
  try {
    const blob = await outputManager.exportStoryboardPNG()
    if (!blob) return ''
    const url = URL.createObjectURL(blob)
    try {
      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('image load failed'))
        img.src = url
      })
      const targetW = 420
      const targetH = Math.max(200, Math.round((img.height / Math.max(1, img.width)) * targetW))
      const canvas = document.createElement('canvas')
      canvas.width = targetW
      canvas.height = targetH
      const ctx = canvas.getContext('2d')
      if (!ctx) return ''
      ctx.drawImage(img, 0, 0, targetW, targetH)
      return canvas.toDataURL('image/jpeg', 0.78)
    } finally {
      URL.revokeObjectURL(url)
    }
  } catch {
    return ''
  }
}

export const StudioPage: React.FC<StudioPageProps> = ({
  projectId,
  onNavigate,
  onNotify,
}) => {
  const [project, setProject] = useState<ProjectDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  // 重命名弹窗
  const [renameOpen, setRenameOpen] = useState(false)
  const [titleInput, setTitleInput] = useState('')

  const cameraCount = usePlannerStore(s => s.project.cameras.length)
  const actorCount = usePlannerStore(s => s.project.actors.length)
  const hydratedRef = useRef(false)

  useEffect(() => {
    let active = true
    hydratedRef.current = false
    setLoading(true)
    setError('')
    setDirty(false)

    api
      .getProject(projectId)
      .then(res => {
        if (!active) return
        setProject(res.project)
        setTitleInput(res.project.title)
        setTimeout(() => {
          hydratedRef.current = true
        }, 120)
      })
      .catch(err => {
        if (!active) return
        setError(err instanceof Error ? err.message : '加载项目失败')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [projectId])

  // 监听 Store 内的项目变更，标记“有未保存更改”
  useEffect(() => {
    const unsub = usePlannerStore.subscribe((state, prevState) => {
      if (!hydratedRef.current) return
      if (state.project !== prevState.project) {
        setDirty(true)
      }
    })
    return () => unsub()
  }, [])

  const handleSaveToCloud = useCallback(async () => {
    if (!project || saving) return
    setSaving(true)
    try {
      const currentData = outputManager.exportProject()
      const thumbnail = await makeCompressedThumbnail()
      const res = await api.updateProject(project.id, {
        title: project.title,
        projectData: currentData,
        ...(thumbnail ? { thumbnail } : {}),
      })
      setProject(prev =>
        prev
          ? {
              ...prev,
              title: res.project.title,
              description: res.project.description,
              sceneTemplate: res.project.sceneTemplate,
              cameraCount: res.project.cameraCount,
              actorCount: res.project.actorCount,
              duration: res.project.duration,
              thumbnail: res.project.thumbnail,
              updatedAt: res.project.updatedAt,
            }
          : res.project
      )
      setDirty(false)
      onNotify('已保存最新三维场景与机位数据至云端')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [project, saving, onNotify])

  // 支持 Ctrl/Cmd + S 快捷保存到云端
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSaveToCloud()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSaveToCloud])

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!project || !titleInput.trim()) return
    try {
      const res = await api.updateProject(project.id, { title: titleInput.trim() })
      setProject(prev => (prev ? { ...prev, title: res.project.title } : prev))
      setRenameOpen(false)
      onNotify('项目名称已更新')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '重命名失败')
    }
  }

  const handleExportLog = useCallback(
    async (entry: ExportLogEntry) => {
      if (!project) return
      try {
        await api.createExport({
          projectId: project.id,
          exportType: entry.exportType,
          fileName: entry.fileName,
          payloadPreview: entry.payloadPreview,
        })
        onNotify(`已自动归档导出记录：${entry.fileName}`)
      } catch {
        // 归档记录失败不阻断本地下载
      }
    },
    [project, onNotify]
  )

  if (loading) {
    return (
      <div className="zj-studio-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div>正在加载三维分镜场景与光学配置...</div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="zj-studio-page" style={{ alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <div className="zj-error-box">{error || '未能打开指定项目'}</div>
        <button type="button" className="zj-btn" onClick={() => onNavigate('/projects')}>
          返回我的项目列表
        </button>
      </div>
    )
  }

  return (
    <div className="zj-studio-page">
      <header className="zj-studio-bar">
        <div className="zj-studio-bar-left">
          <button
            type="button"
            className="zj-btn zj-btn-sm"
            onClick={() => onNavigate('/projects')}
          >
            ← 返回项目列表
          </button>
          <button
            type="button"
            className="zj-studio-title-btn"
            onClick={() => {
              setTitleInput(project.title)
              setRenameOpen(true)
            }}
            title="点击修改项目标题"
          >
            {project.title}
          </button>
          <span className="zj-tag">📷 {cameraCount} 机位</span>
          <span className="zj-tag zj-tag-teal">🧍 {actorCount} 角色</span>
        </div>

        <div className="zj-studio-bar-right">
          <span
            style={{
              fontSize: 12,
              color: dirty ? 'var(--accent-amber)' : 'var(--accent-teal)',
            }}
          >
            {dirty ? '● 有未保存更改' : '✓ 已同步云端'}
          </span>
          <button
            type="button"
            className="zj-btn zj-btn-primary zj-btn-sm"
            disabled={saving}
            onClick={handleSaveToCloud}
          >
            {saving ? '保存中...' : '保存到云端 (⌘/Ctrl+S)'}
          </button>
        </div>
      </header>

      <div className="zj-studio-canvas-area">
        <CameraPlanner
          key={project.id}
          projectId={project.id}
          initialData={project.projectData}
          onExportLog={handleExportLog}
        />
      </div>

      <ModalDialog open={renameOpen} title="修改项目标题" onClose={() => setRenameOpen(false)}>
        <form className="zj-form" onSubmit={handleRenameSubmit}>
          <div className="zj-field">
            <label htmlFor="studio-rename-input">新项目名称</label>
            <input
              id="studio-rename-input"
              type="text"
              value={titleInput}
              onChange={e => setTitleInput(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zj-btn" onClick={() => setRenameOpen(false)}>
              取消
            </button>
            <button type="submit" className="zj-btn zj-btn-primary">
              保存名称
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
