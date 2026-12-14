// Dusk Lake · 黄昏湖畔 — Canvas 渲染（全部绘制逻辑，无玩法状态写入）
import { VIEW_W, VIEW_H, WATER_Y, SPOTS, TIMES, RODS, LINES, BAITS, TUNING } from './config.js';
import { findById, todayValue, todayTotal, owns } from './world.js';

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
let zones = [];

function zone(id, x, y, w, h) {
  zones.push({ id, x, y, w, h });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size, color, align = 'left', weight = '') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function wrapLines(ctx, text, size, maxW) {
  ctx.font = `${size}px ${FONT}`;
  const out = [];
  let cur = '';
  for (const ch of text) {
    if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out.slice(0, 2);
}

function button(ctx, id, x, y, w, h, text, active, disabled) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = active ? '#e8734a' : disabled ? 'rgba(60,60,80,0.55)' : 'rgba(20,16,40,0.75)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffb27d' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, 14, disabled ? '#8b8fa3' : '#ffffff', 'center');
  if (!disabled) zone(id, x, y, w, h);
}

function coinIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f5b942';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe1a1';
  ctx.fill();
}

// ---------- 场景 ----------
function drawSky(ctx, w, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 1);
  // 太阳 / 月亮 + 光晕
  const glow = ctx.createRadialGradient(pal.sunX, pal.sunY, 4, pal.sunX, pal.sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, pal.sun + '55');
  glow.addColorStop(1, pal.sun + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(pal.sunX - 150, pal.sunY - 150, 300, 300);
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 26, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();
  if (w.timeId === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 197.3) % VIEW_W;
      const sy = (i * 89.7) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(w.clock * 0.7 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawRidges(ctx, pal) {
  ctx.fillStyle = pal.ridgeFar;
  ctx.beginPath();
  ctx.moveTo(0, 372);
  ctx.lineTo(90, 302); ctx.lineTo(180, 344); ctx.lineTo(300, 292); ctx.lineTo(420, 352);
  ctx.lineTo(560, 306); ctx.lineTo(700, 356); ctx.lineTo(850, 296); ctx.lineTo(1000, 352);
  ctx.lineTo(1150, 312); ctx.lineTo(1280, 348); ctx.lineTo(1280, WATER_Y); ctx.lineTo(0, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.ridgeNear;
  ctx.beginPath();
  ctx.moveTo(0, 384);
  ctx.lineTo(140, 332); ctx.lineTo(320, 378); ctx.lineTo(520, 336); ctx.lineTo(760, 382);
  ctx.lineTo(980, 342); ctx.lineTo(1280, 386); ctx.lineTo(1280, WATER_Y); ctx.lineTo(0, WATER_Y);
  ctx.closePath(); ctx.fill();
}

function drawPier(ctx, w) {
  // 木栈道
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(40, 352, 175, 14);
  ctx.fillStyle = '#7a5a38';
  for (let x = 44; x < 212; x += 14) ctx.fillRect(x, 352, 11, 14);
  ctx.fillStyle = '#4a3319';
  for (const px of [56, 122, 188]) ctx.fillRect(px, 366, 9, 34);
  // 草地
  ctx.fillStyle = '#2f5d33';
  ctx.beginPath();
  ctx.moveTo(0, 398); ctx.lineTo(0, 356); ctx.lineTo(60, 348); ctx.lineTo(150, 358);
  ctx.lineTo(230, 372); ctx.lineTo(260, 398); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3f7a44';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const gx = 8 + i * 16;
    ctx.beginPath(); ctx.moveTo(gx, 372); ctx.lineTo(gx + 3, 352 - (i % 3) * 4); ctx.stroke();
  }
  // 垂钓者剪影
  ctx.fillStyle = '#171226';
  ctx.beginPath(); ctx.arc(150, 322, 10, 0, Math.PI * 2); ctx.fill(); // 头
  ctx.beginPath(); ctx.arc(150, 312, 13, Math.PI, 0); ctx.fill(); // 帽
  ctx.fillRect(137, 310, 26, 3);
  ctx.beginPath(); ctx.moveTo(138, 332); ctx.lineTo(162, 332); ctx.lineTo(158, 360); ctx.lineTo(142, 360); ctx.closePath(); ctx.fill(); // 身
  ctx.fillRect(142, 358, 6, 16); ctx.fillRect(152, 358, 6, 16); // 腿
  // 竿
  ctx.strokeStyle = '#171226';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(158, 334); ctx.lineTo(216, 308); ctx.stroke();
}

function drawWater(ctx, w, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(1, pal.waterBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
  // 阳光水道
  const sx = pal.sunX;
  for (let i = 0; i < 11; i++) {
    const y = WATER_Y + 14 + i * 26;
    const ww = 26 + i * 13;
    const a = 0.22 * (1 - i / 12) * (0.75 + 0.25 * Math.sin(w.clock * 1.3 + i));
    ctx.fillStyle = `rgba(255, 190, 110, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(sx, y, ww, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // 涟漪横纹
  ctx.strokeStyle = 'rgba(180, 190, 230, 0.10)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 13; i++) {
    const y = WATER_Y + 26 + i * 24;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + w.clock * 0.9 + i * 1.7) * 2.5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // 扩散涟漪
  for (const s of w.splashes) {
    const a = Math.max(0, 0.55 * (1 - s.r / s.max));
    ctx.strokeStyle = `rgba(220, 230, 255, ${a.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r, s.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLine(ctx, w) {
  if (w.phase === 'idle') return;
  const tipX = 216, tipY = 308;
  const endX = w.bobber.x, endY = w.bobber.y + (w.bobber.dip || 0);
  const sag = w.phase === 'fight' ? 26 : 64;
  ctx.strokeStyle = 'rgba(240, 244, 255, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + endX) / 2, Math.min(tipY, endY) + sag, endX, endY);
  ctx.stroke();
}

function drawBobber(ctx, w) {
  if (w.phase === 'idle') return;
  const x = w.bobber.x, y = w.bobber.y + (w.bobber.dip || 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y + 8, 8, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
  // 浮漂：上红下白
  ctx.beginPath(); ctx.ellipse(x, y, 6, 10, 0, Math.PI, 0); ctx.fillStyle = '#e23b3b'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y, 6, 10, 0, 0, Math.PI); ctx.fillStyle = '#f4f6f8'; ctx.fill();
  ctx.fillStyle = '#e23b3b';
  ctx.fillRect(x - 1, y - 16, 2, 8);
}

function drawFish(ctx, w) {
  const f = w.fish;
  if (!f || w.phase !== 'fight') return;
  const spec = f.spec;
  const len = 42 + f.cm * 0.9;
  const h = len * 0.34;
  const leap = Math.abs(Math.sin(f.leap * 2.6)) * 34;
  const x = w.bobber.x, y = w.bobber.y - 14 - leap;
  const tilt = -0.35 + Math.sin(f.leap * 2.6) * 0.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // 尾
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0); ctx.lineTo(-len / 2 - 18, -h * 0.8); ctx.lineTo(-len / 2 - 18, h * 0.8);
  ctx.closePath(); ctx.fill();
  // 身
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = spec.color;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, h * 0.32, len * 0.36, h * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = spec.belly;
  ctx.fill();
  // 背鳍
  ctx.beginPath();
  ctx.moveTo(-len * 0.1, -h * 0.85); ctx.lineTo(len * 0.12, -h * 0.85); ctx.lineTo(0, -h * 1.35);
  ctx.closePath(); ctx.fillStyle = spec.color; ctx.fill();
  // 眼
  ctx.beginPath(); ctx.arc(len * 0.3, -h * 0.22, 5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.arc(len * 0.32, -h * 0.22, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
  // 鳃线
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.12, 0, h * 0.7, -1.2, 1.2); ctx.stroke();
  ctx.restore();
  // 水花圈
  ctx.strokeStyle = 'rgba(220,230,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(w.bobber.x, w.bobber.y + 8, 26 + leap * 0.3, 8, 0, 0, Math.PI * 2); ctx.stroke();
}

// ---------- HUD ----------
function drawHud(ctx, w) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  coinIcon(ctx, 46, 32, 11);
  label(ctx, `金币：${w.coins}`, 64, 33, 18, '#ffd27d', 'left', 'bold');
  label(ctx, `渔获 ${w.catches.length} 条 · 今日价值 ${todayTotal(w)} 金币`, 190, 33, 17, '#e8e6f2');
  const gear = `${findById(SPOTS, w.spotId).name} · ${findById(TIMES, w.timeId).name} · ${findById(RODS, w.rodId).name} / ${findById(LINES, w.lineId).name} / ${findById(BAITS, w.baitId).name}`;
  label(ctx, `钓点：${gear}`, VIEW_W - 36, 33, 15, '#c9c6d8', 'right');
}

function drawTopButtons(ctx, w) {
  let x = 32;
  for (const s of SPOTS) {
    const locked = !w.unlocked.has(s.id);
    const active = w.spotId === s.id;
    button(ctx, `spot:${s.id}`, x, 76, 112, 30, `${SPOTS.indexOf(s) + 1}.${s.name}${locked ? '(锁)' : ''}`, active, locked);
    x += 120;
  }
  x = 404;
  for (const t of TIMES) {
    const active = w.timeId === t.id;
    rr(ctx, x, 76, 62, 30, 8);
    ctx.fillStyle = active ? '#5b5bd6' : 'rgba(20,16,40,0.75)';
    ctx.fill();
    ctx.strokeStyle = active ? '#9d9df5' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1; ctx.stroke();
    label(ctx, t.name, x + 31, 92, 14, '#fff', 'center');
    zone(`time:${t.id}`, x, 76, 62, 30);
    x += 70;
  }
  button(ctx, 'shop', 1058, 76, 92, 30, '商店 (S)', w.shopOpen, false);
  button(ctx, 'log', 1158, 76, 92, 30, '日志 (L)', w.logOpen, false);
}

function drawFightPanel(ctx, w) {
  const f = w.fish;
  if (!f || w.phase !== 'fight') return;
  const line = findById(LINES, w.lineId);
  const px = 385, py = 545, pw = 510, ph = 92;
  rr(ctx, px, py, pw, ph, 14);
  ctx.fillStyle = 'rgba(12, 10, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1; ctx.stroke();
  label(ctx, `张力：${Math.round(f.tension)}%`, px + 18, py + 22, 15, '#ffd27d', 'left', 'bold');
  label(ctx, `断线警戒：${line.snap}%`, px + pw - 18, py + 22, 14, '#f87171', 'right');
  // 张力条
  const bx = px + 18, bw = pw - 36, by = py + 38, bh = 16;
  rr(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
  const tg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  tg.addColorStop(0, '#22c55e'); tg.addColorStop(0.55, '#eab308'); tg.addColorStop(1, '#ef4444');
  const tw = Math.max(0, Math.min(1, f.tension / 140)) * bw;
  if (tw > 2) { rr(ctx, bx, by, tw, bh, 8); ctx.fillStyle = tg; ctx.fill(); }
  ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx + (line.snap / 140) * bw, by - 3); ctx.lineTo(bx + (line.snap / 140) * bw, by + bh + 3); ctx.stroke();
  label(ctx, '收线进度', px + 18, py + 62, 14, '#cbd5e1');
  label(ctx, `${Math.round(f.progress)}%`, px + pw - 18, py + 62, 14, '#7dd3fc', 'right', 'bold');
  const pbx = px + 18, pbw = pw - 36, pby = py + 70, pbh = 12;
  rr(ctx, pbx, pby, pbw, pbh, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
  const pw2 = Math.max(0, Math.min(1, f.progress / 100)) * pbw;
  if (pw2 > 2) { rr(ctx, pbx, pby, pw2, pbh, 6); ctx.fillStyle = '#38bdf8'; ctx.fill(); }
}

function drawBottomHint(ctx, w) {
  const text = w.clock < w.messageUntil ? w.message : '点击水面抛竿 / 空格抛竿';
  if (!text) return;
  ctx.font = `15px ${FONT}`;
  const tw = Math.max(220, ctx.measureText(text).width + 44);
  const x = (VIEW_W - tw) / 2, y = VIEW_H - 40;
  rr(ctx, x, y, tw, 30, 15);
  ctx.fillStyle = 'rgba(10, 8, 24, 0.72)';
  ctx.fill();
  label(ctx, text, VIEW_W / 2, y + 16, 15, '#e8e6f2', 'center');
}

function drawToast(ctx, w) {
  if (!w.toast || w.clock > w.toastUntil) return;
  const a = Math.max(0, Math.min(1, (w.toastUntil - w.clock) * 1.4));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `bold 20px ${FONT}`;
  const tw = Math.max(240, ctx.measureText(w.toast).width + 56);
  const x = (VIEW_W - tw) / 2, y = 122;
  rr(ctx, x, y, tw, 44, 12);
  ctx.fillStyle = 'rgba(11, 9, 24, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.65)';
  ctx.lineWidth = 1.5; ctx.stroke();
  label(ctx, w.toast, VIEW_W / 2, y + 23, 20, '#ffd27d', 'center', 'bold');
  ctx.restore();
}

// ---------- 商店 ----------
function gearCard(ctx, w, kind, item, x, y, cw) {
  const owned = owns(w, kind, item.id);
  const equipped = (kind === 'rod' && w.rodId === item.id) || (kind === 'line' && w.lineId === item.id) || (kind === 'bait' && w.baitId === item.id);
  rr(ctx, x, y, cw, 84, 10);
  ctx.fillStyle = equipped ? 'rgba(70, 48, 22, 0.85)' : 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = equipped ? 'rgba(255, 178, 125, 0.55)' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1; ctx.stroke();
  label(ctx, item.name, x + 12, y + 18, 16, '#fff', 'left', 'bold');
  const desc = wrapLines(ctx, item.desc, 12, cw - 24);
  desc.forEach((ln, i) => label(ctx, ln, x + 12, y + 40 + i * 15, 12, '#a8a5bb'));
  if (equipped) {
    label(ctx, '使用中', x + 12, y + 70, 13, '#5eead4');
    rr(ctx, x + cw - 76, y + 56, 64, 24, 6);
    ctx.fillStyle = 'rgba(94, 234, 212, 0.25)'; ctx.fill();
    label(ctx, '已装备', x + cw - 44, y + 69, 12, '#5eead4', 'center');
  } else if (owned) {
    label(ctx, '已拥有', x + 12, y + 70, 13, '#cbd5e1');
    rr(ctx, x + cw - 76, y + 56, 64, 24, 6);
    ctx.fillStyle = '#e8734a'; ctx.fill();
    label(ctx, '装备', x + cw - 44, y + 69, 13, '#fff', 'center');
    zone(`buy:${kind}:${item.id}`, x + cw - 76, y + 56, 64, 24);
  } else {
    label(ctx, `${item.cost} 金币`, x + 12, y + 70, 13, '#ffd27d');
    const afford = w.coins >= item.cost;
    rr(ctx, x + cw - 76, y + 56, 64, 24, 6);
    ctx.fillStyle = afford ? '#e8734a' : '#475569'; ctx.fill();
    label(ctx, '购买', x + cw - 44, y + 69, 13, '#fff', 'center');
    if (afford) zone(`buy:${kind}:${item.id}`, x + cw - 76, y + 56, 64, 24);
  }
}

function drawShop(ctx, w) {
  if (!w.shopOpen) return;
  const px = 215, py = 100, pw = 850, ph = 565;
  rr(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = 'rgba(14, 11, 30, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 178, 125, 0.4)';
  ctx.lineWidth = 1.5; ctx.stroke();
  label(ctx, '渔具商店', px + 30, py + 38, 28, '#ffd27d', 'left', 'bold');
  rr(ctx, px + pw - 130, py + 20, 100, 30, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
  label(ctx, '关闭 (S)', px + pw - 80, py + 36, 14, '#fff', 'center');
  zone('close', px + pw - 130, py + 20, 100, 30);
  const cols = [
    { title: '鱼竿', kind: 'rod', items: RODS },
    { title: '鱼线', kind: 'line', items: LINES },
    { title: '鱼饵', kind: 'bait', items: BAITS },
  ];
  cols.forEach((col, ci) => {
    const cx = px + 30 + ci * 280;
    label(ctx, col.title, cx, py + 76, 17, '#e8e6f2', 'left', 'bold');
    col.items.forEach((item, i) => gearCard(ctx, w, col.kind, item, cx, py + 92 + i * 94, 240));
  });
  // 钓点解锁
  const sy = py + 392;
  label(ctx, '钓点解锁', px + 30, sy, 17, '#e8e6f2', 'left', 'bold');
  SPOTS.forEach((s, i) => {
    const x = px + 30 + i * 280;
    const unlocked = w.unlocked.has(s.id);
    rr(ctx, x, sy + 16, 240, 76, 10);
    ctx.fillStyle = unlocked ? 'rgba(94, 234, 212, 0.10)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    label(ctx, s.name, x + 12, sy + 34, 15, '#fff', 'left', 'bold');
    const d = wrapLines(ctx, s.desc, 11, 216);
    d.forEach((ln, j) => label(ctx, ln, x + 12, sy + 54 + j * 14, 11, '#a8a5bb'));
    if (unlocked) {
      label(ctx, '已解锁', x + 12, sy + 80, 13, '#5eead4');
    } else {
      label(ctx, `解锁：${s.cost} 金币`, x + 12, sy + 80, 13, '#ffd27d');
      const afford = w.coins >= s.cost;
      rr(ctx, x + 164, sy + 58, 64, 26, 6);
      ctx.fillStyle = afford ? '#16a34a' : '#475569'; ctx.fill();
      label(ctx, '解锁', x + 196, sy + 72, 13, '#fff', 'center');
      if (afford) zone(`unlock:${s.id}`, x + 164, sy + 58, 64, 26);
    }
  });
  coinIcon(ctx, px + 42, py + ph - 28, 10);
  label(ctx, `金币：${w.coins}`, px + 60, py + ph - 27, 16, '#ffd27d', 'left', 'bold');
  label(ctx, '按 S 或点击右上角关闭商店', px + pw - 30, py + ph - 27, 14, '#cbd5e1', 'right');
}

// ---------- 日志 ----------
function drawLog(ctx, w) {
  if (!w.logOpen) return;
  const px = 720, py = 118, pw = 515, ph = 537;
  rr(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = 'rgba(14, 11, 30, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 178, 125, 0.4)';
  ctx.lineWidth = 1.5; ctx.stroke();
  label(ctx, '今日渔获日志', px + 28, py + 34, 22, '#ffd27d', 'left', 'bold');
  rr(ctx, px + pw - 96, py + 18, 68, 28, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
  label(ctx, '关闭', px + pw - 62, py + 33, 13, '#fff', 'center');
  zone('close', px + pw - 96, py + 18, 68, 28);
  let y = py + 66;
  w.catches.forEach((c, i) => {
    rr(ctx, px + 16, y, pw - 32, 42, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    rr(ctx, px + 26, y + 10, 46, 22, 6);
    ctx.fillStyle = 'rgba(99, 102, 241, 0.35)'; ctx.fill();
    label(ctx, c.time, px + 49, y + 22, 12, '#dbeafe', 'center');
    label(ctx, c.name, px + 84, y + 22, 15, '#fff', 'left', 'bold');
    label(ctx, `${c.kg.toFixed(1)}kg`, px + 210, y + 22, 14, '#cbd5e1', 'center');
    label(ctx, `${c.value}金币`, px + 300, y + 22, 14, '#ffd27d', 'center');
    if (c.sold) {
      label(ctx, '已卖出', px + pw - 60, y + 22, 13, '#8b8fa3', 'center');
    } else {
      rr(ctx, px + pw - 96, y + 8, 64, 26, 6);
      ctx.fillStyle = '#16a34a'; ctx.fill();
      label(ctx, '出售', px + pw - 64, y + 22, 13, '#fff', 'center');
      zone(`sell:${i}`, px + pw - 96, y + 8, 64, 26);
    }
    y += 48;
  });
  const fy = py + ph - 52;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.moveTo(px + 20, fy - 14); ctx.lineTo(px + pw - 20, fy - 14); ctx.stroke();
  label(ctx, `今日总价值：${todayTotal(w)} 金币`, px + 28, fy + 4, 16, '#ffd27d', 'left', 'bold');
  label(ctx, `渔获：${w.catches.length} 条`, px + 28, fy + 28, 14, '#cbd5e1', 'left');
  const anyUnsold = w.catches.some((c) => !c.sold);
  rr(ctx, px + pw - 140, fy - 8, 112, 38, 8);
  ctx.fillStyle = anyUnsold ? '#e8734a' : '#475569'; ctx.fill();
  label(ctx, '一键全卖', px + pw - 84, fy + 12, 15, '#fff', 'center', 'bold');
  if (anyUnsold) zone('sellall', px + pw - 140, fy - 8, 112, 38);
}

export function drawScene(ctx, w) {
  zones = [];
  const pal = findById(TIMES, w.timeId);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, w, pal);
  drawRidges(ctx, pal);
  drawWater(ctx, w, pal);
  drawPier(ctx, w);
  drawLine(ctx, w);
  drawBobber(ctx, w);
  drawFish(ctx, w);
  drawHud(ctx, w);
  drawTopButtons(ctx, w);
  drawFightPanel(ctx, w);
  drawToast(ctx, w);
  drawBottomHint(ctx, w);
  drawShop(ctx, w);
  drawLog(ctx, w);
  return zones;
}
