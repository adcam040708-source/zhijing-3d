import React, { useCallback, useEffect, useState } from 'react'
import { api, getStoredToken, setStoredToken, type UserProfile } from './services/api'
import { Navbar, type RouteName } from './components/Navbar'
import { AuthDialog, ProfileDialog } from './components/AuthDialog'
import { HomePage } from './pages/HomePage'
import { TemplatesPage } from './pages/TemplatesPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { GuidePage } from './pages/GuidePage'
import { StudioPage } from './pages/StudioPage'

interface ParsedRoute {
  name: RouteName
  projectId?: string
}

function parseHashRoute(): ParsedRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  if (raw.startsWith('/studio/')) {
    const id = decodeURIComponent(raw.slice('/studio/'.length).split('?')[0])
    if (id) return { name: 'studio', projectId: id }
  }
  if (raw === '/templates') return { name: 'templates' }
  if (raw === '/projects') return { name: 'projects' }
  if (raw === '/guide') return { name: 'guide' }
  return { name: 'home' }
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<ParsedRoute>(parseHashRoute)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [authChecking, setAuthChecking] = useState(Boolean(getStoredToken()))

  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login')
  const [profileOpen, setProfileOpen] = useState(false)
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null)
  const [toast, setToast] = useState('')

  const showToast = useCallback((message: string) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setAuthChecking(false)
      return
    }
    api
      .getMe()
      .then(res => setUser(res.user))
      .catch(() => {
        setStoredToken('')
        setUser(null)
      })
      .finally(() => setAuthChecking(false))
  }, [])

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`
    window.location.hash = `#${normalized}`
  }, [])

  const openAuth = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthInitialTab(tab)
    setAuthDialogOpen(true)
  }, [])

  const handleUseTemplate = useCallback(
    async (templateId: string) => {
      if (!user) {
        setPendingTemplateId(templateId)
        openAuth('login')
        showToast('请先登录账号，随后自动为您基于模板创建项目')
        return
      }
      try {
        const res = await api.useTemplate(templateId)
        showToast(`已基于模板创建项目“${res.project.title}”`)
        navigate(`/studio/${res.project.id}`)
      } catch (err) {
        showToast(err instanceof Error ? err.message : '基于模板创建项目失败')
      }
    },
    [user, openAuth, showToast, navigate]
  )

  const handleAuthenticated = useCallback(
    async (loggedUser: UserProfile) => {
      setUser(loggedUser)
      showToast(`欢迎回来，${loggedUser.nickname}`)
      if (pendingTemplateId) {
        const tplId = pendingTemplateId
        setPendingTemplateId(null)
        try {
          const res = await api.useTemplate(tplId)
          navigate(`/studio/${res.project.id}`)
          return
        } catch (err) {
          showToast(err instanceof Error ? err.message : '模板创建失败')
        }
      }
    },
    [pendingTemplateId, navigate, showToast]
  )

  const handleLogout = useCallback(() => {
    setStoredToken('')
    setUser(null)
    showToast('已安全退出登录')
    if (route.name === 'studio') {
      navigate('/')
    }
  }, [route.name, navigate, showToast])

  if (route.name === 'studio' && route.projectId) {
    if (authChecking) {
      return (
        <div className="zj-studio-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div>正在验证登录会话...</div>
        </div>
      )
    }
    if (!user) {
      return (
        <div className="zj-shell">
          <Navbar
            currentRoute="studio"
            user={null}
            onNavigate={navigate}
            onOpenAuth={openAuth}
            onOpenProfile={() => setProfileOpen(true)}
          />
          <main className="zj-section">
            <div className="zj-container">
              <div className="zj-card" style={{ maxWidth: 480, margin: '48px auto', textAlign: 'center', padding: 32 }}>
                <h1 style={{ marginTop: 0, fontSize: 20 }}>请先登录以打开此 3D 分镜工程</h1>
                <p style={{ marginBottom: 20 }}>工作台需要验证你的创作者会话，以确保云端数据安全读写。</p>
                <button type="button" className="zj-btn zj-btn-primary" onClick={() => openAuth('login')}>
                  登录智镜 3D
                </button>
              </div>
            </div>
          </main>
          <AuthDialog
            open={authDialogOpen}
            initialTab={authInitialTab}
            onClose={() => setAuthDialogOpen(false)}
            onAuthenticated={handleAuthenticated}
          />
        </div>
      )
    }

    return (
      <>
        <StudioPage projectId={route.projectId} onNavigate={navigate} onNotify={showToast} />
        {toast && <div className="zj-toast" role="status">{toast}</div>}
      </>
    )
  }

  return (
    <div className="zj-shell">
      <Navbar
        currentRoute={route.name}
        user={user}
        onNavigate={navigate}
        onOpenAuth={openAuth}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {route.name === 'home' && (
        <HomePage
          user={user}
          onNavigate={navigate}
          onOpenAuth={openAuth}
          onQuickUseTemplate={handleUseTemplate}
        />
      )}

      {route.name === 'templates' && (
        <TemplatesPage onUseTemplate={handleUseTemplate} />
      )}

      {route.name === 'projects' && (
        <ProjectsPage
          user={user}
          onNavigate={navigate}
          onOpenAuth={openAuth}
          onNotify={showToast}
        />
      )}

      {route.name === 'guide' && <GuidePage onNavigate={navigate} />}

      <footer className="zj-footer">
        <div className="zj-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span>智镜 3D — 在线影视分镜与机位预演平台 · 数字媒体技术本科毕业设计作品</span>
          <span>React 19 + Three.js + Node.js + SQLite 全栈架构</span>
        </div>
      </footer>

      <AuthDialog
        open={authDialogOpen}
        initialTab={authInitialTab}
        onClose={() => {
          setAuthDialogOpen(false)
          setPendingTemplateId(null)
        }}
        onAuthenticated={handleAuthenticated}
      />

      <ProfileDialog
        open={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onUpdated={u => {
          setUser(u)
          showToast('个人资料已更新')
        }}
        onLogout={handleLogout}
      />

      {toast && <div className="zj-toast" role="status">{toast}</div>}
    </div>
  )
}
