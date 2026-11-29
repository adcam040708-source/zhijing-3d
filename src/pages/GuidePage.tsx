import React from 'react'

interface GuidePageProps {
  onNavigate: (path: string) => void
}

const SHORTCUTS = [
  { key: '鼠标左键拖拽', desc: '在 3D 视口空白处旋转轨道观察视角；点击物体/机位/角色实现射线拾取选中' },
  { key: '鼠标右键菜单', desc: '快速在光标处放置机位、添加角色或记录当前位置为 K 帧轨迹点' },
  { key: '滚轮 / 双指缩放', desc: '拉近或推远观察摄像机' },
  { key: 'W / E / R', desc: '切换 3D 空间操纵器模式（移动 / 旋转 / 缩放）' },
  { key: 'Ctrl / ⌘ + Z', desc: '撤销上一步三维编辑或参数调整' },
  { key: 'Ctrl / ⌘ + Y / Shift+Z', desc: '重做已撤销的操作' },
  { key: 'Ctrl / ⌘ + S', desc: '将当前场景、机位与视口缩略图保存同步至云端 SQLite 数据库' },
]

export const GuidePage: React.FC<GuidePageProps> = ({ onNavigate }) => {
  return (
    <main className="zj-section">
      <div className="zj-container">
        <div className="zj-section-head">
          <div>
            <h1 className="zj-section-title" style={{ fontSize: 28 }}>
              影视光学计算与工作台操作指南
            </h1>
            <p className="zj-section-sub">
              了解智镜 3D 的数学光学模型、五面板架构与高效快捷键组合
            </p>
          </div>
          <button type="button" className="zj-btn zj-btn-primary" onClick={() => onNavigate('/projects')}>
            前往项目工作台
          </button>
        </div>

        <div className="zj-grid-2" style={{ marginBottom: 24 }}>
          <section className="zj-card">
            <div className="zj-tag" style={{ marginBottom: 10 }}>光学模型 01</div>
            <h3>视场角（FOV）实时计算</h3>
            <p style={{ marginBottom: 12 }}>
              工作台依据所选电影摄影机传感器高度（如全画幅 24mm、Super35 18.66mm）与镜头焦距 f，实时计算垂直视场角：
            </p>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: '#0b0d17',
                fontFamily: 'monospace',
                fontSize: 13,
                color: '#8f96ff',
              }}
            >
              FOV = 2 × arctan(sensorH / (2 × focal)) × (180 / π)
            </div>
          </section>

          <section className="zj-card">
            <div className="zj-tag zj-tag-teal" style={{ marginBottom: 10 }}>光学模型 02</div>
            <h3>超焦距与景深（DOF）范围</h3>
            <p style={{ marginBottom: 12 }}>
              结合弥散圆标准（0.03mm）、光圈值 N 与对焦距离（支持在 3D 视口直接拖拽蓝色对焦手柄），计算清晰前后景界限：
            </p>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: '#0b0d17',
                fontFamily: 'monospace',
                fontSize: 13,
                color: '#6bf0dc',
              }}
            >
              H = f² / (N × c) + f ； Near = H·d / (H + d - f) ； Far = H·d / (H - d - f)
            </div>
          </section>
        </div>

        <section className="zj-card" style={{ marginBottom: 24 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>五面板工作台分区导览</h2>
          <div className="zj-grid-3" style={{ marginTop: 14 }}>
            <div>
              <h3 style={{ fontSize: 14 }}>A. 顶部工具栏</h3>
              <p>切换选择/放置/移动/旋转模式，选择机位/物体/灯光/路径工具，撤销重做与数据导出。</p>
            </div>
            <div>
              <h3 style={{ fontSize: 14 }}>B. 左侧资源侧栏</h3>
              <p>管理多台摄影机机位、向场景拖放 12 种道具模型、应用内置布景与人物角色列表。</p>
            </div>
            <div>
              <h3 style={{ fontSize: 14 }}>C. 中央 3D 视口 + 画中画</h3>
              <p>Three.js 实时渲染画布，支持三轴变换 Gizmo、K 帧幽灵虚影与右上角实时机位取景器。</p>
            </div>
            <div>
              <h3 style={{ fontSize: 14 }}>D. 右侧属性面板</h3>
              <p>调节焦距、传感器画幅、光圈、位置坐标、朝向角度与运镜方式预设。</p>
            </div>
            <div>
              <h3 style={{ fontSize: 14 }}>E. 底部时间轴与分镜表</h3>
              <p>时间轴播放控制、一键记录关键帧（K 帧）以及 3×3 / 5×5 分镜表编排。</p>
            </div>
          </div>
        </section>

        <section className="zj-table-wrap">
          <table className="zj-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>快捷键 / 交互手势</th>
                <th>对应功能说明</th>
              </tr>
            </thead>
            <tbody>
              {SHORTCUTS.map(row => (
                <tr key={row.key}>
                  <td>
                    <span className="zj-tag">{row.key}</span>
                  </td>
                  <td>{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}
