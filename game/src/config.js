// Dusk Lake · 黄昏湖畔 — 数据表与调参
// 所有数值都由本文件集中定义，world.js 只读这里，render.js 只读这里。

export const VIEW_W = 1280;
export const VIEW_H = 720;
// 水面线高度：天空占上半，湖面占下半
export const WATER_Y = 398;

// ---------- 钓点 ----------
export const SPOTS = [
  { id: 'pier', name: '湖畔码头', cost: 0, desc: '水势平缓的木质码头，常有近岸小鱼与鲫鱼群出没。' },
  { id: 'lotus', name: '荷花湾', cost: 120, desc: '开满荷花的浅滩水域，藏着不少中型鱼。' },
  { id: 'deep', name: '深水区', cost: 300, desc: '湖心深水区，风浪微起，大物与传说级鱼种在此出没。' },
];

// ---------- 时段与天空配色 ----------
export const TIMES = [
  {
    id: 'dawn', name: '清晨',
    skyTop: '#3b2d5e', skyMid: '#b65f7a', skyLow: '#f7b267',
    sun: '#ffe9a8', sunX: 880, sunY: 300,
    waterTop: '#4a3a6e', waterBot: '#241a3e',
    ridgeFar: '#4c3a72', ridgeNear: '#33254f',
  },
  {
    id: 'dusk', name: '黄昏',
    skyTop: '#241a44', skyMid: '#8e3b5e', skyLow: '#ff7a3d',
    sun: '#ffd27d', sunX: 905, sunY: 330,
    waterTop: '#3d2f63', waterBot: '#1d1533',
    ridgeFar: '#453165', ridgeNear: '#2c2044',
  },
  {
    id: 'night', name: '夜晚',
    skyTop: '#0b1030', skyMid: '#232a55', skyLow: '#3a3f6e',
    sun: '#f4f1de', sunX: 905, sunY: 180,
    waterTop: '#1c2140', waterBot: '#0d1026',
    ridgeFar: '#232847', ridgeNear: '#161a33',
  },
];

// ---------- 渔具 ----------
export const RODS = [
  { id: 'bamboo', name: '竹竿', cost: 0, cast: 0.55, pull: 1.0, desc: '轻巧朴素的入门竹竿，适合近岸垂钓。' },
  { id: 'carbon', name: '碳素竿', cost: 150, cast: 0.8, pull: 1.25, desc: '高弹性碳素纤维竿，抛投更远且控鱼更稳。' },
  { id: 'dragon', name: '龙纹竿', cost: 400, cast: 1.0, pull: 1.5, desc: '名匠手作雕龙竿，直探深水区冲击巨物。' },
];
export const LINES = [
  { id: 'cotton', name: '棉线', cost: 0, snap: 96, desc: '传统编织棉线，面对猛鱼冲击容易崩断。' },
  { id: 'nylon', name: '尼龙线', cost: 80, snap: 112, desc: '富有延展性的透明钓线，耐拉且隐蔽性好。' },
  { id: 'braid', name: '大力马线', cost: 220, snap: 130, desc: '超强编织主线，轻松承受激烈洗鳃。' },
];
export const BAITS = [
  { id: 'dough', name: '面团', cost: 0, waitMin: 4, waitMax: 9, big: 0.08, desc: '清香面饵，经济实惠，吸引常见底层鱼类。' },
  { id: 'worm', name: '红虫', cost: 30, waitMin: 3, waitMax: 6, big: 0.15, desc: '鲜活鱼饵辅料，大幅缩短等鱼咬钩的时间。' },
  { id: 'spinner', name: '亮片', cost: 90, waitMin: 2, waitMax: 5, big: 0.3, desc: '水下反光拟饵，专攻大鱼与稀有鱼种。' },
];

// ---------- 鱼种 ----------
// perKg: 每公斤价值（金币）；cm: 体长范围；power: 挣扎强度；rarity: 出现权重
export const FISH = [
  { id: 'rock', name: '青石鲷', minKg: 0.8, maxKg: 1.6, perKg: 20, minCm: 18, maxCm: 30, color: '#e8836b', belly: '#f6c9a8', power: 1.0, rarity: 10, spots: ['pier', 'lotus', 'deep'], times: ['dawn', 'dusk', 'night'] },
  { id: 'redtail', name: '赤尾鲈', minKg: 1.0, maxKg: 2.0, perKg: 20, minCm: 22, maxCm: 34, color: '#e86a5a', belly: '#f2d8b3', power: 1.15, rarity: 9, spots: ['pier', 'lotus', 'deep'], times: ['dawn', 'dusk', 'night'] },
  { id: 'lotus', name: '荷叶鳅', minKg: 0.6, maxKg: 1.2, perKg: 24, minCm: 16, maxCm: 26, color: '#7fb069', belly: '#d9e8b0', power: 0.9, rarity: 8, spots: ['lotus', 'deep'], times: ['dawn', 'dusk'] },
  { id: 'silver', name: '银刀鱼', minKg: 1.2, maxKg: 2.2, perKg: 24, minCm: 26, maxCm: 40, color: '#c9d4e0', belly: '#f2f5f8', power: 1.25, rarity: 7, spots: ['pier', 'lotus', 'deep'], times: ['dusk', 'night'] },
  { id: 'moon', name: '月光鳝', minKg: 1.0, maxKg: 1.8, perKg: 23, minCm: 30, maxCm: 46, color: '#b9a7e6', belly: '#e6defa', power: 1.3, rarity: 6, spots: ['pier', 'lotus', 'deep'], times: ['dusk', 'night'] },
  { id: 'gold', name: '金背鲤', minKg: 1.5, maxKg: 3.0, perKg: 26, minCm: 28, maxCm: 44, color: '#f2b134', belly: '#ffe9a8', power: 1.5, rarity: 3, spots: ['lotus', 'deep'], times: ['dawn', 'dusk'] },
  { id: 'glow', name: '夜光鲶', minKg: 2.0, maxKg: 4.0, perKg: 30, minCm: 34, maxCm: 48, color: '#5ec8c0', belly: '#c8f2e8', power: 1.8, rarity: 2, spots: ['deep'], times: ['night'] },
];

// ---------- 玩法调参 ----------
export const TUNING = {
  startCoins: 50,
  // 咬钩：浮漂先轻点两次，再正式下沉；正式咬钩窗口（秒）
  nibbleDips: 2,
  biteWindowSec: 1.5,
  // 搏斗：收线速率（进度/秒）、松线回落、张力模型
  reelRate: 34, // 每秒收线进度（按住时），需跑赢松线回落
  slackRate: 5, // 松线时每秒回落的进度
  tensionRise: 26,
  tensionFall: 34,
  surgeEverySec: 2.2,
  surgeAdd: 16,
  slackEscapeSec: 2.4,
  // 抛竿动画时长
  castFlySec: 0.45,
};
