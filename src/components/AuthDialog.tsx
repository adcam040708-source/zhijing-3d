import React, { useEffect, useState } from 'react'
import { api, setStoredToken, type UserProfile } from '../services/api'
import { ModalDialog } from './ModalDialog'

interface AuthDialogProps {
  open: boolean
  initialTab?: 'login' | 'register'
  onClose: () => void
  onAuthenticated: (user: UserProfile) => void
}

export const AuthDialog: React.FC<AuthDialogProps> = ({
  open,
  initialTab = 'login',
  onClose,
  onAuthenticated,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // 登录表单状态
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // 注册表单状态
  const [signupName, setSignupName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')

  useEffect(() => {
    if (open) {
      setTab(initialTab)
      setError('')
    }
  }, [open, initialTab])

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword })
      setStoredToken(res.token)
      onAuthenticated(res.user)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.register({
        email: signupEmail,
        password: signupPassword,
        nickname: signupName,
      })
      setStoredToken(res.token)
      onAuthenticated(res.user)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败')
    } finally {
      setLoading(false)
    }
  }

  const fillDemoAccount = () => {
    setTab('login')
    setLoginEmail('demo@zhijing3d.com')
    setLoginPassword('123456')
    setError('')
  }

  return (
    <ModalDialog
      open={open}
      title={tab === 'login' ? '登录智镜 3D 平台' : '注册创作者账号'}
      onClose={onClose}
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          type="button"
          className={`zj-pill ${tab === 'login' ? 'active' : ''}`}
          onClick={() => {
            setTab('login')
            setError('')
          }}
        >
          账号登录
        </button>
        <button
          type="button"
          className={`zj-pill ${tab === 'register' ? 'active' : ''}`}
          onClick={() => {
            setTab('register')
            setError('')
          }}
        >
          新用户注册
        </button>
      </div>

      {error && (
        <div className="zj-error-box" style={{ marginBottom: 14 }} role="alert">
          {error}
        </div>
      )}

      {tab === 'login' ? (
        <form className="zj-form" onSubmit={handleLoginSubmit}>
          <div className="zj-field">
            <label htmlFor="signin-email">电子邮箱</label>
            <input
              type="email"
              id="signin-email"
              name="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="name@example.com"
              value={loginEmail}
              onChange={e => setLoginEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="zj-field">
            <label htmlFor="signin-password">登录密码</label>
            <div className="zj-password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="signin-password"
                name="password"
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="请输入密码"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="zj-btn zj-btn-sm"
                onClick={() => setShowPassword(v => !v)}
              >
                {showPassword ? '隐藏' : '显示'}
              </button>
            </div>
          </div>

          <button type="submit" className="zj-btn zj-btn-primary" disabled={loading}>
            {loading ? '正在登录...' : '登录平台'}
          </button>

          <button
            type="button"
            className="zj-btn zj-btn-teal"
            onClick={fillDemoAccount}
            disabled={loading}
          >
            一键填入演示账号（demo@zhijing3d.com）
          </button>
        </form>
      ) : (
        <form className="zj-form" onSubmit={handleSignupSubmit}>
          <div className="zj-field">
            <label htmlFor="signup-name">创作者昵称</label>
            <input
              type="text"
              id="signup-name"
              name="name"
              autoComplete="name"
              enterKeyHint="next"
              placeholder="例如：张导演"
              value={signupName}
              onChange={e => setSignupName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="zj-field">
            <label htmlFor="signup-email">电子邮箱</label>
            <input
              type="email"
              id="signup-email"
              name="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="name@example.com"
              value={signupEmail}
              onChange={e => setSignupEmail(e.target.value)}
              required
            />
          </div>

          <div className="zj-field">
            <label htmlFor="signup-password">设置密码（至少 6 位）</label>
            <div className="zj-password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="signup-password"
                name="new-password"
                autoComplete="new-password"
                enterKeyHint="done"
                minLength={6}
                placeholder="至少 6 位字符"
                value={signupPassword}
                onChange={e => setSignupPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="zj-btn zj-btn-sm"
                onClick={() => setShowPassword(v => !v)}
              >
                {showPassword ? '隐藏' : '显示'}
              </button>
            </div>
          </div>

          <button type="submit" className="zj-btn zj-btn-primary" disabled={loading}>
            {loading ? '正在创建...' : '创建账号'}
          </button>
        </form>
      )}
    </ModalDialog>
  )
}

interface ProfileDialogProps {
  open: boolean
  user: UserProfile | null
  onClose: () => void
  onUpdated: (user: UserProfile) => void
  onLogout: () => void
}

export const ProfileDialog: React.FC<ProfileDialogProps> = ({
  open,
  user,
  onClose,
  onUpdated,
  onLogout,
}) => {
  const [nickname, setNickname] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open && user) {
      setNickname(user.nickname)
      setBio(user.bio)
      setError('')
    }
  }, [open, user])

  if (!user) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await api.updateProfile({ nickname, bio })
      onUpdated(res.user)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalDialog open={open} title="个人中心与账号设置" onClose={onClose}>
      <form className="zj-form" onSubmit={handleSave}>
        {error && (
          <div className="zj-error-box" role="alert">
            {error}
          </div>
        )}
        <div className="zj-field">
          <label htmlFor="profile-email">账号邮箱</label>
          <input id="profile-email" type="email" value={user.email} disabled />
        </div>
        <div className="zj-field">
          <label htmlFor="profile-nickname">创作者昵称</label>
          <input
            id="profile-nickname"
            type="text"
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="zj-field">
          <label htmlFor="profile-bio">个人简介</label>
          <textarea
            id="profile-bio"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="介绍一下你的创作方向..."
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 6 }}>
          <button
            type="button"
            className="zj-btn zj-btn-danger"
            onClick={() => {
              onLogout()
              onClose()
            }}
          >
            退出登录
          </button>
          <button type="submit" className="zj-btn zj-btn-primary" disabled={saving}>
            {saving ? '保存中...' : '保存资料'}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
