import { CONFIG } from './config.js';
import { FishingWorld } from './world.js';
import { SoundEngine } from './audio.js';
import { Renderer } from './render.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedRaw = params.get('seed');
const seedParsed = Number(seedRaw);
const seed = seedRaw !== null && Number.isFinite(seedParsed) ? seedParsed : 1;

const canvas = document.getElementById('game');
let world = new FishingWorld(seed);
const sound = new SoundEngine();
const renderer = new Renderer(canvas);

const shotMode = Boolean(shot);
if (shotMode) {
  world.setShotMode(shot);
}

let prevState = world.state;
let prevBiteActive = world.biteWindow > 0;
let reelSoundTimer = 0;
let nowMs = 0;
let lastTime = performance.now();

function toLogicalCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CONFIG.canvas.width / Math.max(1, rect.width);
  const scaleY = CONFIG.canvas.height / Math.max(1, rect.height);
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function handleButtonHit(btnId) {
  if (btnId === 'start') {
    world.startGame();
    sound.clickSound();
    return true;
  }
  if (btnId === 'continue') {
    world.primaryAction();
    sound.clickSound();
    return true;
  }
  if (btnId === 'sell-all') {
    const before = world.coins;
    world.sellAll();
    if (world.coins > before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId.startsWith('sell-')) {
    const idx = Number(btnId.slice(5));
    const before = world.coins;
    world.sellFish(idx);
    if (world.coins > before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId.startsWith('buy-rod-')) {
    const idx = Number(btnId.slice(8));
    const before = world.coins;
    world.buyItem('rod', idx);
    if (world.coins < before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId.startsWith('buy-line-')) {
    const idx = Number(btnId.slice(9));
    const before = world.coins;
    world.buyItem('line', idx);
    if (world.coins < before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId.startsWith('buy-bait-')) {
    const idx = Number(btnId.slice(9));
    const before = world.coins;
    world.buyItem('bait', idx);
    if (world.coins < before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId.startsWith('unlock-spot-')) {
    const idx = Number(btnId.slice(12));
    const before = world.coins;
    world.buySpot(idx);
    if (world.coins < before) sound.coinSound();
    else sound.clickSound();
    return true;
  }
  if (btnId === 'close-shop' || btnId === 'toggle-shop') {
    world.toggleShop();
    sound.clickSound();
    return true;
  }
  if (btnId === 'close-log' || btnId === 'toggle-log') {
    world.toggleLog();
    sound.clickSound();
    return true;
  }
  if (btnId.startsWith('spot-')) {
    const idx = Number(btnId.slice(5));
    world.setSpot(idx);
    sound.clickSound();
    return true;
  }
  if (btnId.startsWith('time-')) {
    const idx = Number(btnId.slice(5));
    world.setTime(idx);
    sound.clickSound();
    return true;
  }
  return false;
}

canvas.addEventListener('click', (e) => {
  if (shotMode) return;
  sound.ensure();
  const pt = toLogicalCoords(e.clientX, e.clientY);

  const buttons = renderer.buttons || [];
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
      if (handleButtonHit(b.id)) return;
    }
  }

  if (world.shopOpen || world.logOpen) return;

  if (world.state === 'title') {
    world.primaryAction();
    sound.clickSound();
  } else if (world.state === 'idle') {
    world.cast(pt.x, pt.y);
    if (world.state === 'casting') sound.castWhoosh();
  } else if (world.state === 'waiting' && world.biteWindow > 0) {
    world.primaryAction();
    if (world.state === 'fighting') sound.biteAlert();
  } else if (world.state === 'caught') {
    world.primaryAction();
    sound.clickSound();
  }
});

canvas.addEventListener('mousedown', () => {
  if (shotMode) return;
  sound.ensure();
  if (world.state === 'fighting' && !world.shopOpen && !world.logOpen) {
    world.holding = true;
  }
});

window.addEventListener('mouseup', () => {
  if (shotMode) return;
  world.holding = false;
});

window.addEventListener('blur', () => {
  world.holding = false;
});

window.addEventListener('keydown', (e) => {
  if (shotMode) return;
  sound.ensure();

  if (e.code === 'Space') {
    e.preventDefault();
    if (world.state === 'fighting' && !world.shopOpen && !world.logOpen) {
      world.holding = true;
      return;
    }
    if (e.repeat) return;
    if (world.shopOpen || world.logOpen) return;

    if (world.state === 'title') {
      world.primaryAction();
      sound.clickSound();
    } else if (world.state === 'idle') {
      world.cast(760, 520);
      if (world.state === 'casting') sound.castWhoosh();
    } else if (world.state === 'waiting' && world.biteWindow > 0) {
      world.primaryAction();
      if (world.state === 'fighting') sound.biteAlert();
    } else if (world.state === 'caught') {
      world.primaryAction();
      sound.clickSound();
    }
    return;
  }

  if (e.repeat) return;

  if (e.code === 'Enter' && world.state === 'title') {
    world.primaryAction();
    sound.clickSound();
  } else if (e.code === 'KeyS') {
    world.toggleShop();
    sound.clickSound();
  } else if (e.code === 'KeyL') {
    world.toggleLog();
    sound.clickSound();
  } else if (e.code === 'KeyM') {
    sound.setMuted(!sound.muted);
  } else if (e.code === 'KeyR') {
    world = new FishingWorld(seed);
    prevState = world.state;
    prevBiteActive = false;
    reelSoundTimer = 0;
    sound.clickSound();
  } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    const idx = Number(e.code.slice(5)) - 1;
    world.setSpot(idx);
    sound.clickSound();
  } else if (e.code === 'KeyQ') {
    const total = CONFIG.times.length;
    world.setTime((world.timeIndex - 1 + total) % total);
    sound.clickSound();
  } else if (e.code === 'KeyE') {
    const total = CONFIG.times.length;
    world.setTime((world.timeIndex + 1) % total);
    sound.clickSound();
  }
});

window.addEventListener('keyup', (e) => {
  if (shotMode) return;
  if (e.code === 'Space') {
    world.holding = false;
  }
});

function checkTransitions(dt) {
  if (prevState === 'casting' && world.state === 'waiting') {
    sound.splash();
  }

  const biteActive = world.biteWindow > 0;
  if (!prevBiteActive && biteActive && world.state === 'waiting') {
    sound.biteAlert();
  }

  if (prevState === 'fighting' && world.state === 'caught') {
    sound.catchFanfare();
    sound.coinSound();
  } else if (prevState === 'fighting' && world.state === 'idle') {
    if (world.message && world.message.includes('断')) {
      sound.snapSound();
    } else if (world.message && world.message.includes('脱钩')) {
      sound.escapeSound();
    } else {
      sound.escapeSound();
    }
  }

  if (world.state === 'fighting' && world.holding) {
    reelSoundTimer += dt;
    if (reelSoundTimer >= 0.15) {
      reelSoundTimer -= 0.15;
      sound.reelClick();
    }
  } else {
    reelSoundTimer = 0;
  }

  prevState = world.state;
  prevBiteActive = biteActive;
}

function frame(t) {
  if (shotMode) {
    nowMs += 1000 / 60;
    renderer.draw(world, nowMs);
  } else {
    const dt = Math.max(0, Math.min(0.05, (t - lastTime) / 1000));
    lastTime = t;
    nowMs += dt * 1000;
    world.update(dt);
    checkTransitions(dt);
    renderer.draw(world, nowMs);
  }
  requestAnimationFrame(frame);
}

renderer.draw(world, nowMs);
requestAnimationFrame(frame);
