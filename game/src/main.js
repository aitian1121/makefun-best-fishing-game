// Dusk Lake · 黄昏湖畔 — 主循环与输入
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, applyShot, update, castTo, hookFish, buyGear, unlockSpot, sellCatch, sellAll } from './world.js';
import { drawScene } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 0);
const world = createWorld(seedParam > 0 ? seedParam : undefined);
if (params.get('shot')) applyShot(world, params.get('shot'));
window.__dusk = { world };

let zones = []; // 本帧可点击区域：{ id, x, y, w, h }
let prevPhase = world.phase;
let wasReel = false;

function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((ev.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function hitZone(x, y) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.id;
  }
  return null;
}

function doAction(id, x, y) {
  if (!id) return false;
  const [kind, a, b] = id.split(':');
  if (kind === 'spot') {
    if (world.unlocked.has(a)) { world.spotId = a; sfx.click(); }
    return true;
  }
  if (kind === 'time') { world.timeId = a; sfx.click(); return true; }
  if (kind === 'shop') { world.shopOpen = !world.shopOpen; world.logOpen = false; sfx.click(); return true; }
  if (kind === 'log') { world.logOpen = !world.logOpen; world.shopOpen = false; sfx.click(); return true; }
  if (kind === 'close') { world.shopOpen = false; world.logOpen = false; sfx.click(); return true; }
  if (kind === 'buy') {
    if (buyGear(world, a, b)) { sfx.coin(); } else { sfx.click(); }
    return true;
  }
  if (kind === 'unlock') {
    if (unlockSpot(world, a)) { sfx.coin(); }
    return true;
  }
  if (kind === 'sell') {
    if (sellCatch(world, Number(a))) { sfx.coin(); }
    return true;
  }
  if (kind === 'sellall') {
    const n = sellAll(world);
    if (n > 0) sfx.coin();
    return true;
  }
  return false;
}

function pressAt(x, y) {
  sfx.unlock();
  if (world.shopOpen || world.logOpen) {
    const id = hitZone(x, y);
    if (id) { doAction(id); return; }
    if (x > 640 && y > 100 && y < 640) { /* 点面板外空白不做事 */ }
    world.shopOpen = false; world.logOpen = false;
    return;
  }
  const id = hitZone(x, y);
  if (id) { doAction(id); return; }
  if (world.phase === 'idle') {
    if (y > 400) castTo(world, x, y);
  } else if (world.phase === 'bite') {
    hookFish(world);
  }
}

canvas.addEventListener('mousedown', (ev) => {
  const p = toLogical(ev);
  pressAt(p.x, p.y);
  if (world.phase === 'fight') { world.reelHeld = true; }
});
window.addEventListener('mouseup', () => { world.reelHeld = false; });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

window.addEventListener('keydown', (ev) => {
  if (ev.repeat) return;
  const k = ev.key.toLowerCase();
  if (k === ' ') {
    ev.preventDefault();
    sfx.unlock();
    if (world.shopOpen || world.logOpen) { world.shopOpen = false; world.logOpen = false; return; }
    if (world.phase === 'idle') castTo(world, VIEW_W * 0.5, 520);
    else if (world.phase === 'bite') hookFish(world);
    else if (world.phase === 'fight') world.reelHeld = true;
  } else if (k === 's') {
    world.shopOpen = !world.shopOpen; world.logOpen = false;
  } else if (k === 'l') {
    world.logOpen = !world.logOpen; world.shopOpen = false;
  } else if (k === 'm') {
    sfx.toggleMute();
  } else if (k === 'escape') {
    world.shopOpen = false; world.logOpen = false;
  }
});
window.addEventListener('keyup', (ev) => {
  if (ev.key === ' ') world.reelHeld = false;
});

function phaseSound() {
  if (world.phase === prevPhase) return;
  if (prevPhase === 'flying' && world.phase === 'waiting') sfx.plip();
  if (world.phase === 'bite') sfx.bite();
  if (prevPhase === 'fight' && world.phase === 'idle') {
    if (world.catches.length > 0 && world.toast) sfx.caught();
    else sfx.snap();
  }
  prevPhase = world.phase;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  update(world, dt);
  phaseSound();
  if (world.reelHeld && !wasReel) sfx.splash();
  wasReel = world.reelHeld;
  zones = drawScene(ctx, world) || [];
  requestAnimationFrame(frame);
}

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
requestAnimationFrame(frame);
