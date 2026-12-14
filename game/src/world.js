// Dusk Lake · 黄昏湖畔 — 世界状态与玩法模拟
// 只依赖 config.js 的数据表；不做任何绘制，绘制全在 render.js。
import { SPOTS, TIMES, RODS, LINES, BAITS, FISH, TUNING, VIEW_W, WATER_Y } from './config.js';

// 小巧的可播种随机数（mulberry32），截图模式用固定种子求稳，正常游玩用时间播种。
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function findById(list, id) {
  return list.find((e) => e.id === id) || list[0];
}

export function createWorld(seed) {
  return {
    rng: makeRng(seed ?? ((Date.now() % 2147483647) + 1)),
    clock: 0,
    coins: TUNING.startCoins,
    catches: [], // { time, name, kg, value, sold }
    spotId: 'pier',
    timeId: 'dusk',
    rodId: 'bamboo',
    lineId: 'cotton',
    baitId: 'dough',
    unlocked: new Set(['pier']),
    phase: 'idle', // idle | flying | waiting | bite | fight | toast
    bobber: { x: 0, y: 0, tx: 0, ty: 0, flyT: 0, dip: 0 },
    waitLeft: 0,
    dipsLeft: 0,
    biteLeft: 0,
    fish: null, // { spec, kg, value, cm, tension, progress, slack, surgeIn, leap }
    toast: '',
    toastUntil: 0,
    message: '',
    messageUntil: 0,
    shopOpen: false,
    logOpen: false,
    reelHeld: false,
    splashes: [], // { x, y, r, max, born }
  };
}

export function todayValue(w) {
  return w.catches.reduce((s, c) => s + (c.sold ? 0 : c.value), 0) + w.catches.filter((c) => c.sold).reduce((s, c) => s + 0, 0);
}

export function todayTotal(w) {
  return w.catches.reduce((s, c) => s + c.value, 0);
}

export function showToast(w, text, secs = 2.2) {
  w.toast = text;
  w.toastUntil = w.clock + secs;
}

export function showMessage(w, text, secs = 2.6) {
  w.message = text;
  w.messageUntil = w.clock + secs;
}

// 按钓点 + 时段 + 饵加权挑一条鱼
export function pickFish(w) {
  const bait = findById(BAITS, w.baitId);
  const pool = [];
  for (const f of FISH) {
    if (!f.spots.includes(w.spotId)) continue;
    if (!f.times.includes(w.timeId)) continue;
    let weight = f.rarity;
    if (f.rarity <= 3) weight *= 1 + bait.big * 2;
    pool.push([f, weight]);
  }
  const total = pool.reduce((s, [, wt]) => s + wt, 0);
  let roll = w.rng() * total;
  let spec = pool[pool.length - 1][0];
  for (const [f, wt] of pool) {
    roll -= wt;
    if (roll <= 0) { spec = f; break; }
  }
  const kg = spec.minKg + w.rng() * (spec.maxKg - spec.minKg);
  const cm = spec.minCm + w.rng() * (spec.maxCm - spec.minCm);
  return { spec, kg: Math.round(kg * 10) / 10, value: Math.max(1, Math.round(kg * spec.perKg)), cm: Math.round(cm) };
}

// 抛竿：目标点在水面，距离受竿影响
export function castTo(w, x, y) {
  if (w.phase !== 'idle' || w.shopOpen || w.logOpen) return;
  const rod = findById(RODS, w.rodId);
  const pierX = 150;
  const maxReach = 340 + rod.cast * 620;
  const tx = Math.min(Math.max(x, pierX + 120), pierX + maxReach);
  const ty = Math.min(Math.max(y, WATER_Y + 60), WATER_Y + 240);
  w.bobber.tx = tx; w.bobber.ty = ty;
  w.bobber.x = pierX + 60; w.bobber.y = WATER_Y - 120;
  w.bobber.flyT = 0;
  w.phase = 'flying';
}

function beginWaiting(w) {
  const bait = findById(BAITS, w.baitId);
  w.waitLeft = bait.waitMin + w.rng() * (bait.waitMax - bait.waitMin);
  w.dipsLeft = TUNING.nibbleDips;
  w.phase = 'waiting';
  showMessage(w, '等待咬钩……', 99);
}

function beginFight(w) {
  const picked = pickFish(w);
  w.fish = {
    ...picked,
    tension: 22,
    progress: 0,
    slack: 0,
    surgeIn: 1.2 + w.rng() * 1.2,
    leap: 0,
  };
  w.phase = 'fight';
  showMessage(w, '上钩了！按住鼠标 / 空格收线，松开泄力！', 99);
}

export function hookFish(w) {
  if (w.phase !== 'bite') return;
  beginFight(w);
}

export function update(w, dt) {
  w.clock += dt;
  if (w.demo && w.phase === 'fight' && w.fish) {
    // 演示截图：只推进跃出动画，冻结张力/收线/脱钩
    w.fish.leap += dt;
    return;
  }
  for (const s of w.splashes) s.r += dt * 90;
  w.splashes = w.splashes.filter((s) => s.r < s.max);

  if (w.phase === 'flying') {
    w.bobber.flyT += dt / TUNING.castFlySec;
    const t = Math.min(1, w.bobber.flyT);
    const e = 1 - (1 - t) * (1 - t);
    w.bobber.x = (150 + 60) + (w.bobber.tx - 210) * e;
    w.bobber.y = (WATER_Y - 120) + (w.bobber.ty - (WATER_Y - 120)) * e - Math.sin(t * Math.PI) * 90;
    if (t >= 1) {
      w.bobber.x = w.bobber.tx; w.bobber.y = w.bobber.ty;
      w.splashes.push({ x: w.bobber.x, y: w.bobber.y, r: 4, max: 46, born: w.clock });
      beginWaiting(w);
    }
    return;
  }

  if (w.phase === 'waiting') {
    w.waitLeft -= dt;
    // 浮漂轻点：假咬，提醒玩家盯紧
    if (w.dipsLeft > 0 && w.waitLeft < 1.6) {
      w.bobber.dip = Math.max(0, Math.sin(w.clock * 9)) * 4;
    } else {
      w.bobber.dip = 0;
    }
    if (w.waitLeft <= 0) {
      if (w.dipsLeft > 0) {
        // 一次轻点耗尽，再等一小会儿就真咬
        w.dipsLeft -= 1;
        w.waitLeft = 0.8 + w.rng() * 0.9;
        w.bobber.dip = 6;
      } else {
        w.phase = 'bite';
        w.biteLeft = TUNING.biteWindowSec;
        w.bobber.dip = 12;
        showMessage(w, '咬钩了！快按鼠标 / 空格！', 99);
      }
    }
    return;
  }

  if (w.phase === 'bite') {
    w.biteLeft -= dt;
    w.bobber.dip = 10 + Math.sin(w.clock * 22) * 3;
    if (w.biteLeft <= 0) {
      w.phase = 'idle';
      w.bobber.dip = 0;
      showMessage(w, '鱼跑了，饵也被吃了……', 2.4);
    }
    return;
  }

  if (w.phase === 'fight' && w.fish) {
    const f = w.fish;
    const rod = findById(RODS, w.rodId);
    const line = findById(LINES, w.lineId);
    f.leap += dt;
    // 鱼的挣扎脉冲
    f.surgeIn -= dt;
    if (f.surgeIn <= 0) {
      f.tension += TUNING.surgeAdd * f.spec.power * (0.7 + w.rng() * 0.6);
      f.surgeIn = TUNING.surgeEverySec * (0.8 + w.rng() * 0.5);
      w.splashes.push({ x: w.bobber.x, y: w.bobber.y, r: 3, max: 34, born: w.clock });
    }
    if (w.reelHeld) {
      f.slack = 0;
      f.progress += TUNING.reelRate * rod.pull * (1 - f.tension / 170) * dt;
      f.tension += TUNING.tensionRise * f.spec.power * dt;
    } else {
      f.tension -= TUNING.tensionFall * dt;
      f.progress -= TUNING.slackRate * dt;
      f.slack += dt;
    }
    f.tension = Math.max(4, Math.min(140, f.tension));
    f.progress = Math.max(0, Math.min(100, f.progress));
    if (f.tension >= line.snap) {
      w.fish = null; w.phase = 'idle'; w.bobber.dip = 0;
      showMessage(w, '啪！线断了，大鱼跑了……', 2.6);
      return;
    }
    if (f.slack >= TUNING.slackEscapeSec) {
      w.fish = null; w.phase = 'idle'; w.bobber.dip = 0;
      showMessage(w, '线太松，鱼脱钩了……', 2.6);
      return;
    }
    if (f.progress >= 100) {
      const entry = { time: findById(TIMES, w.timeId).name, name: f.spec.name, kg: f.kg, value: f.value, sold: false };
      w.catches.push(entry);
      w.fish = null; w.phase = 'idle'; w.bobber.dip = 0;
      showToast(w, `钓到了 ${entry.name} ${entry.kg.toFixed(1)}kg，价值 ${entry.value} 金币！`);
      showMessage(w, '点击水面抛竿 / 空格抛竿', 99);
      return;
    }
  }
}

// ---------- 商店与日志 ----------
export function buyGear(w, kind, id) {
  const table = kind === 'rod' ? RODS : kind === 'line' ? LINES : BAITS;
  const item = table.find((e) => e.id === id);
  if (!item) return false;
  const ownedKey = `${kind}:${id}`;
  w._owned = w._owned || new Set([ 'rod:bamboo', 'line:cotton', 'bait:dough' ]);
  if (w._owned.has(ownedKey)) {
    if (kind === 'rod') w.rodId = id;
    if (kind === 'line') w.lineId = id;
    if (kind === 'bait') w.baitId = id;
    return true;
  }
  if (w.coins < item.cost) return false;
  w.coins -= item.cost;
  w._owned.add(ownedKey);
  if (kind === 'rod') w.rodId = id;
  if (kind === 'line') w.lineId = id;
  if (kind === 'bait') w.baitId = id;
  return true;
}

export function owns(w, kind, id) {
  w._owned = w._owned || new Set([ 'rod:bamboo', 'line:cotton', 'bait:dough' ]);
  return w._owned.has(`${kind}:${id}`);
}

export function unlockSpot(w, id) {
  const spot = SPOTS.find((s) => s.id === id);
  if (!spot || w.unlocked.has(id)) return false;
  if (w.coins < spot.cost) return false;
  w.coins -= spot.cost;
  w.unlocked.add(id);
  w.spotId = id;
  return true;
}

export function sellCatch(w, index) {
  const c = w.catches[index];
  if (!c || c.sold) return false;
  c.sold = true;
  w.coins += c.value;
  return true;
}

export function sellAll(w) {
  let n = 0;
  for (const c of w.catches) {
    if (!c.sold) { c.sold = true; w.coins += c.value; n += 1; }
  }
  return n;
}

// ---------- 截图模式：按 ?shot= 预设确定性状态 ----------
export function applyShot(w, mode) {
  w.demo = true;
  if (mode === 'cast') {
    w.spotId = 'pier'; w.timeId = 'dusk';
    w.bobber.x = 640; w.bobber.y = 520; w.bobber.tx = 640; w.bobber.ty = 520;
    w.phase = 'waiting';
    w.waitLeft = 99;
    showMessage(w, '等待咬钩……', 99);
  } else if (mode === 'fight') {
    w.spotId = 'pier'; w.timeId = 'dusk';
    w.catches = [
      { time: '清晨', name: '青石鲷', kg: 1.0, value: 20, sold: false },
      { time: '黄昏', name: '赤尾鲈', kg: 1.5, value: 30, sold: false },
      { time: '黄昏', name: '银刀鱼', kg: 1.5, value: 36, sold: false },
    ];
    w.bobber.x = 640; w.bobber.y = 470; w.bobber.tx = 640; w.bobber.ty = 470;
    const spec = FISH.find((f) => f.id === 'silver');
    w.fish = { spec, kg: 1.6, value: 38, cm: 34, tension: 68, progress: 55, slack: 0, surgeIn: 2, leap: 0 };
    w.phase = 'fight';
    showMessage(w, '按住鼠标/空格收线，松开泄力！', 99);
  } else if (mode === 'log') {
    w.spotId = 'pier'; w.timeId = 'dusk';
    w.catches = [
      { time: '清晨', name: '青石鲷', kg: 1.0, value: 20, sold: true },
      { time: '夜晚', name: '月光鳝', kg: 1.4, value: 32, sold: false },
      { time: '清晨', name: '赤尾鲈', kg: 1.5, value: 30, sold: false },
      { time: '黄昏', name: '荷叶鳅', kg: 0.9, value: 22, sold: false },
      { time: '黄昏', name: '银刀鱼', kg: 1.6, value: 38, sold: false },
    ];
    w.logOpen = true;
    showMessage(w, '点击水面抛竿 / 空格抛竿', 99);
  } else if (mode === 'shop') {
    w.spotId = 'pier'; w.timeId = 'dusk';
    w.coins = 320;
    w.catches = [
      { time: '清晨', name: '青石鲷', kg: 1.0, value: 20, sold: true },
      { time: '黄昏', name: '赤尾鲈', kg: 1.5, value: 30, sold: true },
      { time: '夜晚', name: '月光鳝', kg: 1.4, value: 32, sold: false },
      { time: '清晨', name: '荷叶鳅', kg: 0.9, value: 22, sold: false },
      { time: '黄昏', name: '银刀鱼', kg: 1.6, value: 38, sold: false },
      { time: '夜晚', name: '金背鲤', kg: 2.1, value: 34, sold: false },
      { time: '黄昏', name: '赤尾鲈', kg: 1.2, value: 24, sold: false },
    ];
    w.shopOpen = true;
    showMessage(w, '点击水面抛竿 / 空格抛竿', 99);
  }
  if (w.phase === 'idle' && !w.shopOpen && !w.logOpen) {
    showMessage(w, '点击水面抛竿 / 空格抛竿', 99);
  }
}
