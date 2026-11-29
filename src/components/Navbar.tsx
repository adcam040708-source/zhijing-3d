import React from 'react'
import type { UserProfile } from '../services/api'

export type RouteName = 'home' | 'templates' | 'projects' | 'guide' | 'studio'

interface NavbarProps {
  currentRoute: RouteName
  user: UserProfile | null
  onNavigate: (path: string) => void
  onOpenAuth: (tab?: 'login' | 'register') => void
  onOpenProfile: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  user,
  onNavigate,
  onOpenAuth,
  onOpenProfile,
}) => {
  return (
    <header className="zj-nav">
      <div className="zj-nav-inner">
        <button type="button" className="zj-brand" onClick={() => onNavigate('/')}>
          <span className="zj-brand-mark">3D</span>
          <span>
            智镜 3D
            <span className="zj-brand-sub">在线影视分镜与机位预演平台</span>
          </span>
        </button>

        <nav className="zj-nav-links" aria-label="主导航">
          <button
            type="button"
            className={`zj-nav-link ${currentRoute === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('/')}
          >
            平台首页
          </button>
          <button
            type="button"
            className={`zj-nav-link ${currentRoute === 'templates' ? 'active' : ''}`}
            onClick={() => onNavigate('/templates')}
          >
            模板广场
          </button>
          <button
            type="button"
            className={`zj-nav-link ${currentRoute === 'projects' ? 'active' : ''}`}
            onClick={() => onNavigate('/projects')}
          >
            我的项目
          </button>
          <button
            type="button"
            className={`zj-nav-link ${currentRoute === 'guide' ? 'active' : ''}`}
            onClick={() => onNavigate('/guide')}
          >
            光学与指南
          </button>
        </nav>

        <div className="zj-nav-actions">
          {user ? (
            <>
              <button
                type="button"
                className="zj-btn zj-btn-primary zj-btn-sm"
                onClick={() => onNavigate('/projects')}
              >
                进入创作台
              </button>
              <button
                type="button"
                className="zj-user-pill"
                onClick={onOpenProfile}
                title="点击查看个人资料"
              >
                <span className="zj-avatar">{user.nickname.slice(0, 1)}</span>
                <span>{user.nickname}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="zj-btn zj-btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                登录
              </button>
              <button
                type="button"
                className="zj-btn zj-btn-primary zj-btn-sm"
                onClick={() => onOpenAuth('register')}
              >
                免费注册
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
