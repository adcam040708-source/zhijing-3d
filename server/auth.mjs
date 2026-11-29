/**
 * 身份认证与密码安全工具模块
 * 使用 Node.js 原生 crypto 实现 scrypt 加盐哈希与标准 HS256 JWT 签发/校验
 */
import crypto from 'node:crypto'

const JWT_SECRET = process.env.JWT_SECRET || 'zhijing-3d-grad-project-secret-2027'
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  return Buffer.from(padded, 'base64').toString('utf8')
}

/**
 * 生成 scrypt 加盐密码哈希，格式：<16字节hex盐>:<64字节hex派生密钥>
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

/**
 * 使用常量时间比对校验明文密码与存储哈希
 */
export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, expectedHex] = storedHash.split(':')
  const actualBuf = crypto.scryptSync(password, salt, 64)
  const expectedBuf = Buffer.from(expectedHex, 'hex')
  if (actualBuf.length !== expectedBuf.length) return false
  return crypto.timingSafeEqual(actualBuf, expectedBuf)
}

/**
 * 签发 HS256 JWT Token
 */
export function signToken(payload, ttlSeconds = TOKEN_TTL_SECONDS) {
  const now = Math.floor(Date.now() / 1000)
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = toBase64Url(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    })
  )
  const data = `${header}.${body}`
  const signature = toBase64Url(
    crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
  )
  return `${data}.${signature}`
}

/**
 * 验证并解析 JWT Token，失败返回 null
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const data = `${header}.${body}`
  const expectedSig = toBase64Url(
    crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
  )
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(fromBase64Url(body))
    if (typeof parsed.exp === 'number' && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/**
 * Express 登录鉴权中间件：从 Authorization: Bearer <token> 读取并挂载 req.user
 */
export function createAuthMiddleware(db) {
  return function requireAuth(req, res, next) {
    const header = req.headers.authorization || ''
    const match = header.match(/^Bearer\s+(.+)$/i)
    if (!match) {
      return res.status(401).json({ error: '请先登录智镜 3D 平台' })
    }
    const payload = verifyToken(match[1])
    if (!payload || !payload.userId) {
      return res.status(401).json({ error: '登录状态已失效，请重新登录' })
    }
    const user = db
      .prepare('SELECT id, email, nickname, bio, created_at, updated_at FROM users WHERE id = ?')
      .get(payload.userId)
    if (!user) {
      return res.status(401).json({ error: '账号不存在或已被删除' })
    }
    req.user = user
    next()
  }
}
