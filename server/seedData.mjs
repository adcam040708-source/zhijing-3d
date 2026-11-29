/**
 * 平台预设模板与示范分镜工程种子数据
 * 所有光学参数（FOV、DOF）严格遵循真实传感器与焦距计算模型
 */

function calcOptics(focal, fstop, focusDist, sensorH = 24) {
  const fovRad = 2 * Math.atan(sensorH / (2 * focal))
  const fov = Math.round(((fovRad * 180) / Math.PI) * 10) / 10
  const coc = 0.03
  const H = (focal * focal) / (fstop * coc) + focal
  const dMm = focusDist * 1000
  const nearMm = (H * dMm) / (H + (dMm - focal))
  const farMm = dMm >= H ? 999999 : (H * dMm) / (H - (dMm - focal))
  const near = Math.round((nearMm / 1000) * 100) / 100
  const far = farMm >= 999000 ? 999 : Math.round((farMm / 1000) * 100) / 100
  const range = far >= 999 ? 999 : Math.round((far - near) * 100) / 100
  return { fov, dof: { near, far, range } }
}

function makeCam({
  id,
  name,
  focal = 50,
  sensorW = 36,
  sensorH = 24,
  fstop = 2.8,
  focusDist = 4,
  height = 1.6,
  position,
  rotation,
  color = 0x7c83ff,
  movement,
  script,
}) {
  const { fov, dof } = calcOptics(focal, fstop, focusDist, sensorH)
  return {
    id,
    name,
    focal,
    sensorW,
    sensorH,
    fstop,
    focusDist,
    height,
    position,
    rotation,
    fov,
    dof,
    color,
    ...(movement ? { movement } : {}),
    ...(script ? { script } : {}),
  }
}

export const SEED_TEMPLATES = [
  {
    slug: 'cafe-dialogue-over-shoulder',
    name: '双人对话正反打（咖啡馆）',
    category: 'dialogue',
    sceneTemplate: 'cafe',
    description: '经典的 A/B 双机位正反打对切方案，包含 50mm 主镜与 85mm 过肩特写机位，以及双人从对坐到起身离席的走位关键帧。',
    highlights: ['50mm + 85mm 双机位', '双人对话走位', '3×3 分镜表预配'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-cafe-1',
          name: 'CAM-01 主景正打',
          focal: 50,
          fstop: 2.8,
          focusDist: 3.6,
          height: 1.45,
          position: { x: -2.4, y: 1.45, z: 2.8 },
          rotation: { yaw: -35, pitch: -4, roll: 0 },
          color: 0x7c83ff,
          movement: { type: 'push', duration: 6 },
          script: { shotId: 'S01', description: '双人咖啡桌交谈全景缓慢推进' },
        }),
        makeCam({
          id: 'cam-cafe-2',
          name: 'CAM-02 过肩特写',
          focal: 85,
          fstop: 1.8,
          focusDist: 2.5,
          height: 1.4,
          position: { x: 2.1, y: 1.4, z: 1.8 },
          rotation: { yaw: 48, pitch: -2, roll: 0 },
          color: 0xff6b35,
          movement: { type: 'pan', duration: 4 },
          script: { shotId: 'S02', description: '主角情绪回应浅景深特写' },
        }),
      ],
      actors: [
        {
          id: 'actor-lin',
          name: '林深',
          role: 'principal',
          position: { x: -0.9, y: 0, z: 0 },
          rotation: { yaw: 90, pitch: 0, roll: 0 },
          height: 1.78,
          color: 0x4ecdc4,
          keyframes: [
            { id: 'ak-cafe-1', time: 0, position: { x: -0.9, y: 0, z: 0 }, rotation: { yaw: 90, pitch: 0, roll: 0 }, action: 'sit' },
            { id: 'ak-cafe-2', time: 6, position: { x: -0.9, y: 0, z: 0 }, rotation: { yaw: 90, pitch: 0, roll: 0 }, action: 'gesture' },
            { id: 'ak-cafe-3', time: 11, position: { x: -1.4, y: 0, z: 1.2 }, rotation: { yaw: 180, pitch: 0, roll: 0 }, action: 'stand' },
          ],
        },
        {
          id: 'actor-su',
          name: '苏晚',
          role: 'supporting',
          position: { x: 0.9, y: 0, z: 0 },
          rotation: { yaw: -90, pitch: 0, roll: 0 },
          height: 1.66,
          color: 0xff6b35,
          keyframes: [
            { id: 'ak-cafe-4', time: 0, position: { x: 0.9, y: 0, z: 0 }, rotation: { yaw: -90, pitch: 0, roll: 0 }, action: 'sit' },
            { id: 'ak-cafe-5', time: 8, position: { x: 0.9, y: 0, z: 0 }, rotation: { yaw: -90, pitch: 0, roll: 0 }, action: 'turn' },
          ],
        },
      ],
      scene: {
        template: 'cafe',
        objects: [
          { id: 'cafe-floor', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 12, y: 1, z: 10 }, color: 0x5c4738 },
          { id: 'cafe-table', type: 'cylinder', position: { x: 0, y: 0.38, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.9, y: 0.76, z: 0.9 }, color: 0x8b4513 },
          { id: 'cafe-counter', type: 'box', position: { x: -3.8, y: 0.9, z: -3.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 3.4, y: 1.8, z: 0.9 }, color: 0x3b2a1e },
          { id: 'cafe-shelf', type: 'box', position: { x: 3.8, y: 1.2, z: -3.4 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 2.2, y: 2.4, z: 0.5 }, color: 0x444455 },
        ],
        lighting: { position: { x: 3, y: 6, z: 4 }, intensity: 1.15, color: 0xffdfb0, preset: 'indoor' },
      },
      path: [
        { id: 'p-cafe-1', position: { x: -2.4, y: 1.45, z: 2.8 }, rotation: { yaw: -35, pitch: -4, roll: 0 }, cameraId: 'cam-cafe-1', t: 0 },
        { id: 'p-cafe-2', position: { x: -1.6, y: 1.45, z: 1.9 }, rotation: { yaw: -38, pitch: -3, roll: 0 }, cameraId: 'cam-cafe-1', t: 0.5 },
        { id: 'p-cafe-3', position: { x: 2.1, y: 1.4, z: 1.8 }, rotation: { yaw: 48, pitch: -2, roll: 0 }, cameraId: 'cam-cafe-2', t: 1 },
      ],
      storyboard: {
        grid: '3x3',
        cells: [
          { index: 0, cameraId: 'cam-cafe-1', label: '建立双人关系' },
          { index: 1, cameraId: 'cam-cafe-2', label: '过肩特写回应' },
          { index: 2, cameraId: 'cam-cafe-1', label: '起身离席收尾' },
        ],
      },
      timeline: { duration: 15, currentTime: 0, playing: false, keyframes: [] },
    },
  },
  {
    slug: 'commercial-studio-orbit',
    name: '商业产品环绕棚拍',
    category: 'commercial',
    sceneTemplate: 'studio',
    description: '适用于广告产品或角色造型的标准棚拍布光与 180° 环绕运镜轨迹，配置 35mm 全景与 85mm 细节机位。',
    highlights: ['4 段环绕关键帧', '35mm + 85mm 棚拍', '三点式强对比布光'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-stu-1',
          name: 'CAM-01 环绕主镜',
          focal: 35,
          fstop: 4.0,
          focusDist: 4.2,
          height: 1.35,
          position: { x: 0, y: 1.35, z: 4.2 },
          rotation: { yaw: 0, pitch: -6, roll: 0 },
          color: 0x35d0ba,
          movement: { type: 'orbit', duration: 8 },
          script: { shotId: 'S01', description: '围绕中心展台 180° 平滑弧线运动' },
        }),
        makeCam({
          id: 'cam-stu-2',
          name: 'CAM-02 细节特写',
          focal: 85,
          fstop: 2.0,
          focusDist: 2.8,
          height: 1.2,
          position: { x: 2.4, y: 1.2, z: 1.6 },
          rotation: { yaw: 56, pitch: -8, roll: 0 },
          color: 0xffb347,
        }),
      ],
      actors: [
        {
          id: 'actor-model',
          name: '主视觉模特',
          role: 'principal',
          position: { x: 0, y: 0, z: 0 },
          rotation: { yaw: 0, pitch: 0, roll: 0 },
          height: 1.76,
          color: 0x7c83ff,
          keyframes: [
            { id: 'ak-stu-1', time: 0, position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, action: 'stand' },
            { id: 'ak-stu-2', time: 5, position: { x: 0, y: 0, z: 0 }, rotation: { yaw: -45, pitch: 0, roll: 0 }, action: 'turn' },
          ],
        },
      ],
      scene: {
        template: 'studio',
        objects: [
          { id: 'stu-floor', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 18, y: 1, z: 18 }, color: 0x1d1f2d },
          { id: 'stu-stage', type: 'cylinder', position: { x: 0, y: 0.15, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 2.4, y: 0.3, z: 2.4 }, color: 0x32364d },
          { id: 'stu-wall', type: 'box', position: { x: 0, y: 2.5, z: -6 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 10, y: 5, z: 0.3 }, color: 0x24283b },
          { id: 'stu-stand-l', type: 'cylinder', position: { x: -3.6, y: 1.1, z: 1.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.25, y: 2.2, z: 0.25 }, color: 0x525870 },
          { id: 'stu-stand-r', type: 'cylinder', position: { x: 3.6, y: 1.1, z: 1.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.25, y: 2.2, z: 0.25 }, color: 0x525870 },
        ],
        lighting: { position: { x: -4, y: 7, z: 5 }, intensity: 1.45, color: 0xf4f7ff, preset: 'dramatic' },
      },
      path: [
        { id: 'p-stu-1', position: { x: -3.5, y: 1.35, z: 2.4 }, rotation: { yaw: -55, pitch: -6, roll: 0 }, cameraId: 'cam-stu-1', t: 0 },
        { id: 'p-stu-2', position: { x: 0, y: 1.35, z: 4.2 }, rotation: { yaw: 0, pitch: -6, roll: 0 }, cameraId: 'cam-stu-1', t: 0.5 },
        { id: 'p-stu-3', position: { x: 3.5, y: 1.35, z: 2.4 }, rotation: { yaw: 55, pitch: -6, roll: 0 }, cameraId: 'cam-stu-1', t: 1 },
      ],
      storyboard: {
        grid: '3x3',
        cells: [
          { index: 0, cameraId: 'cam-stu-1', label: '左侧切入' },
          { index: 1, cameraId: 'cam-stu-2', label: '质感特写' },
        ],
      },
      timeline: { duration: 12, currentTime: 0, playing: false, keyframes: [] },
    },
  },
  {
    slug: 'street-tracking-chase',
    name: '城市街景跟拍追逐',
    category: 'street',
    sceneTemplate: 'street',
    description: '24mm 广角低机位高速跟拍配合高空俯瞰建立镜头，模拟街道建筑群间的奔跑追逐调度。',
    highlights: ['24mm 广角跟拍', '角色奔跑关键帧', '建筑群空间遮挡'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-str-1',
          name: 'CAM-01 低机位跟拍',
          focal: 24,
          fstop: 4.0,
          focusDist: 3.5,
          height: 1.1,
          position: { x: -1.2, y: 1.1, z: 8.5 },
          rotation: { yaw: -8, pitch: 3, roll: 0 },
          color: 0xff6b6b,
          movement: { type: 'track', duration: 8 },
        }),
        makeCam({
          id: 'cam-str-2',
          name: 'CAM-02 高位俯瞰',
          focal: 35,
          fstop: 5.6,
          focusDist: 10,
          height: 6.5,
          position: { x: 4.5, y: 6.5, z: 10 },
          rotation: { yaw: 24, pitch: -28, roll: 0 },
          color: 0x35ffa5,
          movement: { type: 'crane_down', duration: 6 },
        }),
      ],
      actors: [
        {
          id: 'actor-runner',
          name: '追逐者',
          role: 'principal',
          position: { x: 0, y: 0, z: 6 },
          rotation: { yaw: 180, pitch: 0, roll: 0 },
          height: 1.78,
          color: 0x4ecdc4,
          keyframes: [
            { id: 'ak-str-1', time: 0, position: { x: 0, y: 0, z: 6 }, rotation: { yaw: 180, pitch: 0, roll: 0 }, action: 'run' },
            { id: 'ak-str-2', time: 6, position: { x: 0.4, y: 0, z: -2 }, rotation: { yaw: 170, pitch: 0, roll: 0 }, action: 'run' },
            { id: 'ak-str-3', time: 12, position: { x: -0.5, y: 0, z: -9 }, rotation: { yaw: 185, pitch: 0, roll: 0 }, action: 'walk' },
          ],
        },
      ],
      scene: {
        template: 'street',
        objects: [
          { id: 'str-road', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 9, y: 1, z: 32 }, color: 0x323540 },
          { id: 'str-b1', type: 'building', position: { x: -6.5, y: 4, z: -4 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 4, y: 8, z: 7 }, color: 0x555b6e },
          { id: 'str-b2', type: 'building', position: { x: 6.5, y: 3.5, z: -3 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 4, y: 7, z: 7 }, color: 0x626a82 },
          { id: 'str-b3', type: 'building', position: { x: -6.5, y: 5, z: 8 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 4, y: 10, z: 6 }, color: 0x474c5e },
          { id: 'str-car', type: 'car', position: { x: 2.2, y: 0.7, z: 2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 1.2, y: 1.2, z: 1.2 }, color: 0xd9534f },
          { id: 'str-tree', type: 'tree', position: { x: -3.5, y: 2, z: 3 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 1, y: 4, z: 1 }, color: 0x2d6a4f },
        ],
        lighting: { position: { x: 8, y: 14, z: 6 }, intensity: 1.25, color: 0xfff3dc, preset: 'daylight' },
      },
      path: [
        { id: 'p-str-1', position: { x: -1.2, y: 1.1, z: 8.5 }, rotation: { yaw: -8, pitch: 3, roll: 0 }, cameraId: 'cam-str-1', t: 0 },
        { id: 'p-str-2', position: { x: -0.9, y: 1.15, z: 0.5 }, rotation: { yaw: -5, pitch: 2, roll: 0 }, cameraId: 'cam-str-1', t: 0.5 },
        { id: 'p-str-3', position: { x: -1.4, y: 1.2, z: -6.5 }, rotation: { yaw: -10, pitch: 2, roll: 0 }, cameraId: 'cam-str-1', t: 1 },
      ],
      storyboard: {
        grid: '3x3',
        cells: [
          { index: 0, cameraId: 'cam-str-2', label: '街区建立镜头' },
          { index: 1, cameraId: 'cam-str-1', label: '贴地高速跟拍' },
        ],
      },
      timeline: { duration: 15, currentTime: 0, playing: false, keyframes: [] },
    },
  },
  {
    slug: 'living-room-emotional-push',
    name: '客厅情绪慢推叙事',
    category: 'dialogue',
    sceneTemplate: 'living_room',
    description: '居家客厅叙事空间，采用 35mm 缓慢推进至沙发区，表现人物在空间中的孤独感与情绪递进。',
    highlights: ['客厅家具布景', '缓慢推镜路径', '暖色居家光氛围'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-liv-1',
          name: 'CAM-01 慢推主镜',
          focal: 35,
          fstop: 2.0,
          focusDist: 4.5,
          height: 1.5,
          position: { x: 0.5, y: 1.5, z: 4.8 },
          rotation: { yaw: 6, pitch: -4, roll: 0 },
          color: 0x7c83ff,
          movement: { type: 'push', duration: 10 },
        }),
      ],
      actors: [
        {
          id: 'actor-home',
          name: '主角陈默',
          role: 'principal',
          position: { x: 0, y: 0, z: -2.8 },
          rotation: { yaw: 0, pitch: 0, roll: 0 },
          height: 1.75,
          color: 0x62b6cb,
          keyframes: [
            { id: 'ak-liv-1', time: 0, position: { x: 0, y: 0, z: -2.8 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, action: 'sit' },
            { id: 'ak-liv-2', time: 6, position: { x: 0.8, y: 0, z: -1.4 }, rotation: { yaw: -25, pitch: 0, roll: 0 }, action: 'walk' },
          ],
        },
      ],
      scene: {
        template: 'living_room',
        objects: [
          { id: 'liv-floor', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 12, y: 1, z: 10 }, color: 0x6f5b48 },
          { id: 'liv-sofa', type: 'box', position: { x: 0, y: 0.42, z: -3.5 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 3.8, y: 0.84, z: 1.1 }, color: 0x4f3b2c },
          { id: 'liv-table', type: 'box', position: { x: 0, y: 0.24, z: -1.3 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 2.0, y: 0.48, z: 1.0 }, color: 0x3b2c20 },
          { id: 'liv-shelf', type: 'box', position: { x: -4.8, y: 1.1, z: -3.5 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.4, y: 2.2, z: 2.8 }, color: 0x4b4e5e },
        ],
        lighting: { position: { x: -3, y: 5, z: 3 }, intensity: 0.95, color: 0xffd2a6, preset: 'soft' },
      },
      path: [
        { id: 'p-liv-1', position: { x: 0.5, y: 1.5, z: 4.8 }, rotation: { yaw: 6, pitch: -4, roll: 0 }, cameraId: 'cam-liv-1', t: 0 },
        { id: 'p-liv-2', position: { x: 0.2, y: 1.42, z: 1.2 }, rotation: { yaw: 3, pitch: -3, roll: 0 }, cameraId: 'cam-liv-1', t: 1 },
      ],
      storyboard: {
        grid: '3x3',
        cells: [{ index: 0, cameraId: 'cam-liv-1', label: '客厅慢推入画' }],
      },
      timeline: { duration: 12, currentTime: 0, playing: false, keyframes: [] },
    },
  },
  {
    slug: 'suspense-corridor-zoom',
    name: '悬疑长廊压迫感变焦预演',
    category: 'suspense',
    sceneTemplate: 'studio',
    description: '利用 105mm 长焦空间压缩与大光圈极浅景深，测试角色沿纵深走近时背景与前景的虚化关系。',
    highlights: ['105mm 长焦压迫感', 'f/1.4 极浅景深测试', '戏剧性逆光布光'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-sus-1',
          name: 'CAM-01 长焦压迫',
          focal: 105,
          fstop: 1.4,
          focusDist: 6.5,
          height: 1.55,
          position: { x: 0, y: 1.55, z: 7.2 },
          rotation: { yaw: 0, pitch: 0, roll: 0 },
          color: 0xc77dff,
          movement: { type: 'pull', duration: 8 },
        }),
      ],
      actors: [
        {
          id: 'actor-sus',
          name: '神秘人物',
          role: 'principal',
          position: { x: 0, y: 0, z: -2 },
          rotation: { yaw: 0, pitch: 0, roll: 0 },
          height: 1.8,
          color: 0x9d4edd,
          keyframes: [
            { id: 'ak-sus-1', time: 0, position: { x: 0, y: 0, z: -4 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, action: 'stand' },
            { id: 'ak-sus-2', time: 8, position: { x: 0, y: 0, z: 1.5 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, action: 'walk' },
          ],
        },
      ],
      scene: {
        template: 'studio',
        objects: [
          { id: 'sus-floor', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 6, y: 1, z: 20 }, color: 0x161822 },
          { id: 'sus-p1', type: 'box', position: { x: -2.4, y: 1.8, z: -4 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.5, y: 3.6, z: 0.5 }, color: 0x2c3045 },
          { id: 'sus-p2', type: 'box', position: { x: 2.4, y: 1.8, z: -4 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.5, y: 3.6, z: 0.5 }, color: 0x2c3045 },
          { id: 'sus-p3', type: 'box', position: { x: -2.4, y: 1.8, z: 1 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.5, y: 3.6, z: 0.5 }, color: 0x2c3045 },
          { id: 'sus-p4', type: 'box', position: { x: 2.4, y: 1.8, z: 1 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 0.5, y: 3.6, z: 0.5 }, color: 0x2c3045 },
        ],
        lighting: { position: { x: 0, y: 4.5, z: -7 }, intensity: 1.35, color: 0xa5b4fc, preset: 'night' },
      },
      path: [
        { id: 'p-sus-1', position: { x: 0, y: 1.55, z: 7.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, cameraId: 'cam-sus-1', t: 0 },
        { id: 'p-sus-2', position: { x: 0, y: 1.55, z: 5.0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, cameraId: 'cam-sus-1', t: 1 },
      ],
      storyboard: {
        grid: '3x3',
        cells: [{ index: 0, cameraId: 'cam-sus-1', label: '长焦压迫拉镜' }],
      },
      timeline: { duration: 10, currentTime: 0, playing: false, keyframes: [] },
    },
  },
  {
    slug: 'blank-creative-stage',
    name: '空白自由创作舞台',
    category: 'basic',
    sceneTemplate: 'empty',
    description: '包含一块标准地面与一台默认 50mm 全画幅机位的干净工程，适合从零自主搭建角色、道具与运镜路线。',
    highlights: ['标准 50mm 起步机位', '零冗余物体', '自由搭建场景'],
    projectData: {
      version: '4.0',
      cameras: [
        makeCam({
          id: 'cam-base-1',
          name: 'CAM-01',
          focal: 50,
          fstop: 2.8,
          focusDist: 4.5,
          height: 1.6,
          position: { x: 0, y: 1.6, z: 4.5 },
          rotation: { yaw: 0, pitch: -5, roll: 0 },
          color: 0x7c83ff,
        }),
      ],
      actors: [],
      scene: {
        template: 'empty',
        objects: [
          { id: 'base-floor', type: 'plane', position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: { x: 16, y: 1, z: 16 }, color: 0x242636 },
        ],
        lighting: { position: { x: 5, y: 10, z: 5 }, intensity: 1.1, color: 0xffffff, preset: 'daylight' },
      },
      path: [],
      storyboard: { grid: '3x3', cells: [] },
      timeline: { duration: 20, currentTime: 0, playing: false, keyframes: [] },
    },
  },
]
