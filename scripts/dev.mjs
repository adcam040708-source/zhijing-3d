/**
 * 并行启动开发环境的 Express API 后端与 Vite 前端开发服务器
 */
import { spawn } from 'node:child_process'

const children = []

function startProcess(name, cmd, args) {
  const child = spawn(cmd, args, {
    stdio: 'inherit',
    env: process.env,
  })
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] 进程异常退出，退出码: ${code}`)
      shutdown(code)
    }
  })
  children.push(child)
  return child
}

let shuttingDown = false
function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM')
    }
  }
  setTimeout(() => process.exit(code), 150)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

startProcess('server', process.execPath, ['--no-warnings', 'server/index.mjs'])
startProcess('client', 'npx', ['vite', '--host', '127.0.0.1', '--port', '5173'])
