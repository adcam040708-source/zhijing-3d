#!/bin/zsh

# 智镜 3D — macOS 双击一键启动并打开浏览器脚本
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
DEV_URL="http://127.0.0.1:5173/"
PROD_URL="http://127.0.0.1:3001/"
API_HEALTH_URL="http://127.0.0.1:3001/api/health"

# Finder 双击启动时 PATH 精简，自动补充本机 Node 与 Homebrew 路径
for node_bin in "$HOME"/.local/node-*/bin(N); do
  export PATH="$node_bin:$PATH"
done
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  osascript -e 'display alert "无法启动 智镜 3D" message "未检测到 Node.js / npm，请先安装 Node.js 22.5 或更高版本。" as critical' 2>/dev/null || true
  echo "[错误] 未检测到 Node.js / npm，请先安装 Node.js 22.5+。"
  exit 1
fi

cd "$PROJECT_DIR" || exit 1

if [ ! -d node_modules ]; then
  echo "[智镜 3D] 首次运行，正在安装项目依赖..."
  npm install || exit 1
fi

api_is_zhijing() {
  curl --noproxy "*" --silent --fail --max-time 1 "$API_HEALTH_URL" 2>/dev/null | grep -q "zhijing-3d-server"
}

page_is_zhijing() {
  curl --noproxy "*" --silent --fail --max-time 1 "$1" 2>/dev/null | grep -q "智镜 3D"
}

port_listening() {
  curl --noproxy "*" --silent --max-time 1 "$1" >/dev/null 2>&1
}

open_browser() {
  if [ "${NO_BROWSER_OPEN:-0}" != "1" ]; then
    open "$1"
  fi
}

# 1. 若智镜 3D 已在运行（开发模式 5173 或生产模式 3001），直接打开对应地址
if api_is_zhijing && page_is_zhijing "$DEV_URL"; then
  echo "[智镜 3D] 开发服务已在运行，正在打开浏览器: $DEV_URL"
  open_browser "$DEV_URL"
  exit 0
fi

if api_is_zhijing && page_is_zhijing "$PROD_URL"; then
  echo "[智镜 3D] 服务已在运行，正在打开浏览器: $PROD_URL"
  open_browser "$PROD_URL"
  exit 0
fi

# 2. 若 5173 端口被其他程序占用，自动切换到单端口生产模式 (3001)，避免打开错误页面
USE_PROD=0
TARGET_URL="$DEV_URL"
if port_listening "$DEV_URL" && ! page_is_zhijing "$DEV_URL"; then
  USE_PROD=1
  TARGET_URL="$PROD_URL"
  if [ ! -d dist ]; then
    echo "[智镜 3D] 检测到 5173 端口已被其他程序占用，正在构建生产版并以 3001 端口启动..."
    npm run build || exit 1
  else
    echo "[智镜 3D] 检测到 5173 端口已被其他程序占用，切换至 3001 端口启动智镜 3D..."
  fi
fi

echo "=================================================="
echo "  智镜 3D — 在线影视分镜与机位预演平台"
echo "  访问地址: $TARGET_URL"
echo "  演示账号: demo@zhijing3d.com  密码: 123456"
echo "  提示: 保持此窗口开启；关闭窗口或按 Ctrl+C 即可停止"
echo "=================================================="

# 后台等待前后端服务就绪后自动弹出浏览器
(
  for _ in {1..60}; do
    if api_is_zhijing && page_is_zhijing "$TARGET_URL"; then
      echo ""
      echo "[智镜 3D] 服务已就绪，正在浏览器中打开 $TARGET_URL ..."
      open_browser "$TARGET_URL"
      exit 0
    fi
    sleep 0.5
  done
  echo "[智镜 3D] 等待服务就绪超时，请检查上方终端日志。"
) &
WATCHER_PID=$!

cleanup() {
  kill "$WATCHER_PID" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

if [ "$USE_PROD" = "1" ]; then
  npm start
else
  npm run dev
fi
