import { CONFIG } from './config.js';

const FONT_STACK = "'PingFang SC','Microsoft YaHei',sans-serif";

const RARITY_COLORS = {
  common: '#e8edf5',
  uncommon: '#5eead4',
  rare: '#60a5fa',
  epic: '#c084fc',
  legendary: '#fbbf24'
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buttons = [];
    this.dpr = 1;
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
    this.dpr = dpr;
    const w = CONFIG.canvas.width;
    const h = CONFIG.canvas.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(world, nowMs) {
    const ctx = this.ctx;
    const W = CONFIG.canvas.width;
    const H = CONFIG.canvas.height;
    this.buttons = [];

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.font = `14px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';

    this._drawSkyAndSun(ctx, world, nowMs, W);
    this._drawMountains(ctx, world);
    this._drawLake(ctx, world, nowMs, W, H);
    this._drawShoreAndDock(ctx, nowMs);
    this._drawAnglerAndRod(ctx, world, nowMs);
    this._drawLineAndFish(ctx, world, nowMs);

    if (world.state === 'title') {
      this._drawTitleScreen(ctx, W, H, nowMs);
      ctx.restore();
      return;
    }

    this._drawHud(ctx, world, W, H);

    if (world.state === 'fighting') {
      this._drawTensionAndProgress(ctx, world, W);
    }

    if (world.state === 'caught' && world.currentFish) {
      this._drawCaughtModal(ctx, world, W, H);
    }

    if (world.logOpen) {
      this._drawLogPanel(ctx, world, W, H);
    }

    if (world.shopOpen) {
      this._drawShopPanel(ctx, world, W, H);
    }

    if (world.message && world.messageTimer > 0) {
      this._drawMessage(ctx, world, W);
    }

    ctx.restore();
  }

  _addButton(id, x, y, w, h) {
    this.buttons.push({ id, x, y, w, h });
  }

  _roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  _drawSkyAndSun(ctx, world, nowMs, W) {
    const timeIdx = world.timeIndex || 0;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 395);
    if (timeIdx === 2) {
      skyGrad.addColorStop(0, '#161133');
      skyGrad.addColorStop(0.5, '#3b2459');
      skyGrad.addColorStop(0.82, '#c85a3c');
      skyGrad.addColorStop(1, '#f4a964');
    } else if (timeIdx === 1) {
      skyGrad.addColorStop(0, '#221742');
      skyGrad.addColorStop(0.48, '#6f3264');
      skyGrad.addColorStop(0.82, '#ef6d3d');
      skyGrad.addColorStop(1, '#ffc270');
    } else {
      skyGrad.addColorStop(0, '#2b1e4f');
      skyGrad.addColorStop(0.48, '#7d3a6d');
      skyGrad.addColorStop(0.82, '#ff7e3d');
      skyGrad.addColorStop(1, '#ffd27d');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, 395);

    if (timeIdx >= 1) {
      const starAlpha = timeIdx === 2 ? 0.65 : 0.3;
      for (let i = 0; i < 28; i++) {
        const sx = (i * 197 + 43) % W;
        const sy = (i * 89 + 19) % 175;
        const twinkle = 0.55 + 0.45 * Math.sin(nowMs * 0.002 + i * 1.7);
        ctx.fillStyle = `rgba(255, 245, 225, ${(starAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 1.6 : 1.0), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const sunX = 890;
    const sunY = timeIdx === 2 ? 344 : timeIdx === 1 ? 326 : 310;
    const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 175);
    halo.addColorStop(0, 'rgba(255, 238, 178, 0.72)');
    halo.addColorStop(0.45, 'rgba(255, 165, 86, 0.28)');
    halo.addColorStop(1, 'rgba(255, 126, 61, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 175, 0, Math.PI * 2);
    ctx.fill();

    const sunGrad = ctx.createLinearGradient(sunX, sunY - 46, sunX, sunY + 46);
    sunGrad.addColorStop(0, '#fff2ba');
    sunGrad.addColorStop(1, '#ff9f4d');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Soft dusk clouds
    ctx.fillStyle = 'rgba(255, 198, 148, 0.16)';
    for (let i = 0; i < 4; i++) {
      const cx = 210 + i * 270 + Math.sin(nowMs * 0.00015 + i) * 18;
      const cy = 110 + (i % 2) * 48;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 92, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMountains(ctx, world) {
    const timeIdx = world.timeIndex || 0;
    // Far mountain silhouette
    ctx.fillStyle = timeIdx === 2 ? '#291a44' : '#40295c';
    ctx.beginPath();
    ctx.moveTo(0, 388);
    ctx.lineTo(0, 315);
    ctx.lineTo(130, 275);
    ctx.lineTo(255, 308);
    ctx.lineTo(395, 250);
    ctx.lineTo(540, 298);
    ctx.lineTo(685, 260);
    ctx.lineTo(810, 305);
    ctx.lineTo(970, 268);
    ctx.lineTo(1130, 296);
    ctx.lineTo(1280, 258);
    ctx.lineTo(1280, 388);
    ctx.closePath();
    ctx.fill();

    // Near mountain silhouette
    ctx.fillStyle = timeIdx === 2 ? '#1a1230' : '#291b42';
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.lineTo(0, 336);
    ctx.lineTo(165, 312);
    ctx.lineTo(310, 342);
    ctx.lineTo(475, 295);
    ctx.lineTo(620, 338);
    ctx.lineTo(775, 316);
    ctx.lineTo(935, 346);
    ctx.lineTo(1095, 314);
    ctx.lineTo(1280, 334);
    ctx.lineTo(1280, 390);
    ctx.closePath();
    ctx.fill();
  }

  _drawLake(ctx, world, nowMs, W, H) {
    const waterTop = 382;
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, H);
    waterGrad.addColorStop(0, '#5a3a6b');
    waterGrad.addColorStop(0.18, '#362e63');
    waterGrad.addColorStop(0.55, '#1f234c');
    waterGrad.addColorStop(1, '#101633');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterTop, W, H - waterTop);

    // Horizon warm glow band
    const horizonGlow = ctx.createLinearGradient(0, waterTop, 0, waterTop + 55);
    horizonGlow.addColorStop(0, 'rgba(255, 194, 118, 0.35)');
    horizonGlow.addColorStop(1, 'rgba(255, 126, 61, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, waterTop, W, 55);

    // Sunset reflection column
    const sunX = 890;
    for (let i = 0; i < 20; i++) {
      const y = waterTop + 8 + i * 15;
      const t = i / 20;
      const halfW = 52 * (1 - t * 0.55) + Math.sin(nowMs * 0.003 + i * 1.3) * 10;
      const offsetX = Math.sin(nowMs * 0.0022 + i * 0.9) * 8;
      const alpha = (1 - t) * 0.42;
      ctx.fillStyle = `rgba(255, 206, 122, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sunX + offsetX, y, Math.max(8, halfW), 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sine wave water lines
    ctx.lineWidth = 1.3;
    for (let row = 0; row < 14; row++) {
      const baseY = waterTop + 18 + row * 24;
      const alpha = 0.08 + (row / 14) * 0.1;
      ctx.strokeStyle = `rgba(170, 190, 245, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = baseY + Math.sin(x * 0.018 + nowMs * 0.0018 + row * 1.1) * (1.8 + row * 0.15);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Ambient lake ripples near bobber or fight fish
    if (world.state === 'waiting' && world.bobber) {
      const rx = world.bobber.x;
      const ry = world.bobber.y;
      const count = world.biteWindow > 0 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const phase = ((nowMs * (world.biteWindow > 0 ? 0.0018 : 0.0008)) + i / count) % 1;
        const radius = 8 + phase * (world.biteWindow > 0 ? 52 : 28);
        const alpha = (1 - phase) * (world.biteWindow > 0 ? 0.65 : 0.3);
        ctx.strokeStyle = world.biteWindow > 0
          ? `rgba(255, 214, 150, ${alpha.toFixed(3)})`
          : `rgba(198, 224, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = world.biteWindow > 0 ? 2 : 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry + 2, radius, radius * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (world.state === 'fighting') {
      const fx = world.fightFish ? world.fightFish.x : (world.bobber ? world.bobber.x : 740);
      const fy = world.bobber ? world.bobber.y : 520;
      for (let i = 0; i < 4; i++) {
        const phase = ((nowMs * 0.0024) + i * 0.25) % 1;
        const radius = 14 + phase * 68;
        const alpha = (1 - phase) * 0.55;
        ctx.strokeStyle = `rgba(220, 240, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx, fy + 4, radius, radius * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  _drawShoreAndDock(ctx, nowMs) {
    // Grassy shore on left (y 300-395)
    const grassGrad = ctx.createLinearGradient(0, 300, 0, 400);
    grassGrad.addColorStop(0, '#1f442c');
    grassGrad.addColorStop(0.6, '#142e1f');
    grassGrad.addColorStop(1, '#0c1c14');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.moveTo(0, 302);
    ctx.quadraticCurveTo(115, 308, 225, 336);
    ctx.quadraticCurveTo(315, 358, 375, 386);
    ctx.lineTo(0, 396);
    ctx.closePath();
    ctx.fill();

    // Grass blades along bank
    ctx.strokeStyle = '#285636';
    ctx.lineWidth = 2;
    for (let i = 0; i < 32; i++) {
      const gx = 8 + i * 10.5;
      const gy = 310 + (gx / 360) * 68;
      const sway = Math.sin(nowMs * 0.002 + i * 0.6) * 3;
      const bh = 12 + (i % 4) * 5;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 4);
      ctx.quadraticCurveTo(gx + sway * 0.5, gy - bh * 0.5, gx + sway, gy - bh);
      ctx.stroke();
    }

    // Wooden dock extending over edge of water
    // Pilings
    ctx.fillStyle = '#2d1c14';
    const pilings = [88, 148, 208];
    for (const px of pilings) {
      ctx.fillRect(px, 344, 11, 56);
      ctx.fillStyle = '#3d271c';
      ctx.fillRect(px + 2, 344, 4, 56);
      ctx.fillStyle = '#2d1c14';
    }

    // Dock beam
    ctx.fillStyle = '#3a2419';
    ctx.fillRect(58, 344, 178, 10);

    // Dock deck planks
    ctx.fillStyle = '#5c3b28';
    ctx.fillRect(54, 336, 186, 10);
    ctx.strokeStyle = '#2b1a10';
    ctx.lineWidth = 1.5;
    for (let x = 66; x < 236; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 336);
      ctx.lineTo(x, 346);
      ctx.stroke();
    }
    ctx.strokeRect(54, 336, 186, 10);
  }

  _getRodTip(world, nowMs) {
    if (world.state === 'fighting') {
      const pull = (world.tension || 0) / 100;
      const wobble = Math.sin(nowMs * 0.03) * (2 + pull * 4);
      return {
        x: 250 + pull * 10,
        y: 300 + pull * 16 + wobble
      };
    }
    return { x: 250, y: 300 };
  }

  _drawAnglerAndRod(ctx, world, nowMs) {
    // Seated angler silhouette on dock around x=186, y=336
    ctx.fillStyle = '#151226';
    // Dangling legs
    ctx.beginPath();
    ctx.moveTo(196, 334);
    ctx.lineTo(212, 336);
    ctx.lineTo(215, 355);
    ctx.lineTo(207, 355);
    ctx.lineTo(204, 341);
    ctx.lineTo(192, 341);
    ctx.closePath();
    ctx.fill();

    // Torso
    ctx.beginPath();
    ctx.moveTo(182, 336);
    ctx.lineTo(185, 308);
    ctx.lineTo(199, 310);
    ctx.lineTo(200, 336);
    ctx.closePath();
    ctx.fill();

    // Head & fishing hat
    ctx.beginPath();
    ctx.arc(193, 300, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(194, 295, 14, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(193, 294, 7.5, Math.PI, 0);
    ctx.fill();

    // Arm holding rod
    ctx.strokeStyle = '#151226';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(194, 315);
    ctx.lineTo(207, 324);
    ctx.stroke();

    // Fishing rod from hand (202, 326) to tip
    const tip = this._getRodTip(world, nowMs);
    ctx.strokeStyle = '#241815';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(198, 328);
    if (world.state === 'fighting') {
      ctx.quadraticCurveTo(226, 302, tip.x, tip.y);
    } else {
      ctx.quadraticCurveTo(224, 310, tip.x, tip.y);
    }
    ctx.stroke();

    // Rod highlight
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(200, 327);
    ctx.quadraticCurveTo(225, 308, tip.x, tip.y);
    ctx.stroke();
  }

  _drawBobber(ctx, x, y, submerged) {
    ctx.save();
    ctx.translate(x, y);
    if (submerged) {
      ctx.beginPath();
      ctx.rect(-10, -14, 20, 14);
      ctx.clip();
    }
    // Stem
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 7);
    ctx.stroke();

    // Top half (red)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, Math.PI, 0);
    ctx.fill();

    // Bottom half (white)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, 0, Math.PI);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawFishSprite(ctx, x, y, species, dir, angle, scaleMult = 1) {
    // species.size is the fish length in cm (16-46); normalize so a typical
    // fish draws at about 1 unit instead of blowing up to thousands of px.
    const baseSize = ((species && species.size ? species.size : 26) / 20) * scaleMult;
    const len = 34 * baseSize;
    const height = 14 * baseSize;
    const color = (species && species.color) || '#60a5fa';

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir >= 0 ? 1 : -1, 1);
    ctx.rotate(angle);

    // Forked tail
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.78, -height * 0.75);
    ctx.lineTo(-len * 0.62, 0);
    ctx.lineTo(-len * 0.78, height * 0.75);
    ctx.closePath();
    ctx.fill();

    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(-len * 0.12, -height * 0.46);
    ctx.lineTo(-len * 0.25, -height * 0.92);
    ctx.lineTo(len * 0.12, -height * 0.46);
    ctx.closePath();
    ctx.fill();

    // Body ellipse
    const bodyGrad = ctx.createLinearGradient(0, -height * 0.6, 0, height * 0.6);
    bodyGrad.addColorStop(0, color);
    bodyGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, height * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outline
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Pectoral fin
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(len * 0.06, height * 0.16, len * 0.14, height * 0.18, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Gill line
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.arc(len * 0.18, 0, height * 0.34, -0.9, 0.9);
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.3, -height * 0.1, Math.max(2.2, 2.8 * baseSize), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(len * 0.32, -height * 0.1, Math.max(1.2, 1.5 * baseSize), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return {
      mouthX: x + (dir >= 0 ? 1 : -1) * Math.cos(angle) * len * 0.48,
      mouthY: y + Math.sin(angle) * len * 0.48
    };
  }

  _drawLineAndFish(ctx, world, nowMs) {
    const tip = this._getRodTip(world, nowMs);

    if (world.state === 'casting') {
      const from = world.castFrom || tip;
      const target = world.castTarget || { x: 760, y: 520 };
      const t = Math.max(0, Math.min(1, world.castT || 0));
      const bx = from.x + (target.x - from.x) * t;
      const by = from.y + (target.y - from.y) * t - Math.sin(t * Math.PI) * 145;

      ctx.strokeStyle = 'rgba(235, 245, 255, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + bx) * 0.5, Math.min(tip.y, by) - 35, bx, by);
      ctx.stroke();

      this._drawBobber(ctx, bx, by, false);
      return;
    }

    if (world.state === 'waiting' && world.bobber) {
      const biting = world.biteWindow > 0;
      const bobY = world.bobber.y + (biting ? 5 + Math.sin(nowMs * 0.03) * 2 : Math.sin(nowMs * 0.004) * 3);
      const bx = world.bobber.x;

      // Slightly slack line
      ctx.strokeStyle = 'rgba(230, 242, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + bx) * 0.5, Math.max(tip.y, bobY) + 14, bx, bobY - 5);
      ctx.stroke();

      this._drawBobber(ctx, bx, bobY, biting);

      if (biting) {
        // Red exclamation badge above bobber
        const badgeY = bobY - 30 + Math.sin(nowMs * 0.02) * 3;
        ctx.fillStyle = '#ef4444';
        this._roundRect(ctx, bx - 13, badgeY - 14, 26, 26, 8);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 18px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillText('!', bx, badgeY);
        ctx.textAlign = 'left';
      }
      return;
    }

    if (world.state === 'fighting') {
      const fishX = world.fightFish ? world.fightFish.x : (world.bobber ? world.bobber.x : 740);
      const waterY = world.bobber ? world.bobber.y : 520;
      const leap = Math.abs(Math.sin(nowMs * 0.009)) * 24;
      const fishY = waterY - 16 - leap;
      const dir = world.fightFish ? world.fightFish.dir : 1;
      const thrashAngle = Math.sin(nowMs * 0.022) * 0.34;
      const species = world.currentFish ? world.currentFish.species : null;

      // Draw fish leaping out of water
      const mouth = this._drawFishSprite(ctx, fishX, fishY, species, dir, thrashAngle, 1.35);

      // Taut fishing line directly from rod tip to fish mouth
      const tensionRatio = (world.tension || 0) / 100;
      ctx.strokeStyle = tensionRatio > 0.78
        ? 'rgba(255, 160, 140, 0.95)'
        : 'rgba(240, 248, 255, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(mouth.mouthX, mouth.mouthY);
      ctx.stroke();

      // Water splash droplets around fish
      for (let i = 0; i < 12; i++) {
        const phase = ((nowMs * 0.003) + i * 0.17) % 1;
        const spread = (i - 5.5) * 9;
        const px = fishX + spread * (0.4 + phase * 0.9);
        const py = waterY - Math.sin(phase * Math.PI) * (24 + (i % 3) * 10);
        const alpha = (1 - phase) * 0.85;
        ctx.fillStyle = `rgba(225, 245, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 2) * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawTitleScreen(ctx, W, H, nowMs) {
    ctx.fillStyle = 'rgba(11, 9, 24, 0.45)';
    ctx.fillRect(0, 0, W, H);

    this._roundRect(ctx, W / 2 - 340, 150, 680, 380, 20);
    ctx.fillStyle = 'rgba(16, 13, 36, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 46px ${FONT_STACK}`;
    ctx.fillText('Dusk Lake · 黄昏湖畔', W / 2, 232);

    ctx.fillStyle = '#f8c49a';
    ctx.font = `20px ${FONT_STACK}`;
    ctx.fillText('原创钓鱼小游戏', W / 2, 282);

    const pulse = 0.72 + 0.28 * Math.sin(nowMs * 0.004);
    this._roundRect(ctx, W / 2 - 190, 336, 380, 52, 12);
    ctx.fillStyle = `rgba(255, 126, 61, ${(0.88 * pulse).toFixed(3)})`;
    ctx.fill();
    this._addButton('start', 0, 0, W, H);

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.fillText('点击任意处开始 / 按 Enter 开始', W / 2, 362);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `15px ${FONT_STACK}`;
    ctx.fillText('玩法：抛竿 → 等咬钩 → 收线搏斗 → 卖鱼买装备', W / 2, 434);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `13px ${FONT_STACK}`;
    ctx.fillText('快捷键：空格 抛竿/提竿/收线 · S 商店 · L 日志 · M 静音 · 1/2/3 切换钓点', W / 2, 470);
    ctx.textAlign = 'left';
  }

  _drawCoinIcon(ctx, x, y, r) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(x - r * 0.22, y - r * 0.22, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawHud(ctx, world, W, H) {
    // Top bar
    ctx.fillStyle = 'rgba(11, 9, 24, 0.78)';
    ctx.fillRect(0, 0, W, 54);
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(W, 54);
    ctx.stroke();

    // Left HUD: Gold + Catch count & Day value
    this._drawCoinIcon(ctx, 26, 27, 9);
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 16px ${FONT_STACK}`;
    ctx.fillText(`金币：${world.coins}`, 42, 27);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = `15px ${FONT_STACK}`;
    ctx.fillText(`渔获 ${world.catchCount} 条 · 今日价值 ${world.dayValue} 金币`, 170, 27);

    // Right HUD: Spot, Time, Rod/Line/Bait
    const spot = CONFIG.spots[world.spotIndex] || CONFIG.spots[0];
    const time = CONFIG.times[world.timeIndex] || CONFIG.times[0];
    const rod = CONFIG.rods[world.rodIndex] || CONFIG.rods[0];
    const line = CONFIG.lines[world.lineIndex] || CONFIG.lines[0];
    const bait = CONFIG.baits[world.baitIndex] || CONFIG.baits[0];

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `14px ${FONT_STACK}`;
    ctx.fillText(
      `钓点：${spot.name} · 时段：${time.name} · ${rod.name} / ${line.name} / ${bait.name}`,
      W - 20,
      27
    );
    ctx.textAlign = 'left';

    // Secondary compact selector bar below HUD (y=62)
    let sx = 16;
    ctx.font = `13px ${FONT_STACK}`;
    for (let i = 0; i < CONFIG.spots.length; i++) {
      const sp = CONFIG.spots[i];
      const unlocked = world.ownedSpots && world.ownedSpots.has(i);
      const active = world.spotIndex === i;
      const label = unlocked ? `${i + 1}.${sp.name}` : `${i + 1}.${sp.name}(锁)`;
      const bw = Math.max(82, ctx.measureText(label).width + 20);
      this._roundRect(ctx, sx, 62, bw, 28, 7);
      ctx.fillStyle = active ? 'rgba(255, 126, 61, 0.88)' : 'rgba(15, 13, 34, 0.72)';
      ctx.fill();
      ctx.strokeStyle = active ? '#ffd27d' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = unlocked ? '#ffffff' : '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText(label, sx + bw / 2, 76);
      ctx.textAlign = 'left';
      this._addButton(`spot-${i}`, sx, 62, bw, 28);
      sx += bw + 8;
    }

    sx += 12;
    for (let i = 0; i < CONFIG.times.length; i++) {
      const tm = CONFIG.times[i];
      const active = world.timeIndex === i;
      const bw = Math.max(62, ctx.measureText(tm.name).width + 18);
      this._roundRect(ctx, sx, 62, bw, 28, 7);
      ctx.fillStyle = active ? 'rgba(99, 102, 241, 0.85)' : 'rgba(15, 13, 34, 0.72)';
      ctx.fill();
      ctx.strokeStyle = active ? '#c7d2fe' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tm.name, sx + bw / 2, 76);
      ctx.textAlign = 'left';
      this._addButton(`time-${i}`, sx, 62, bw, 28);
      sx += bw + 8;
    }

    // Shop and Log toggle buttons on right below HUD
    const logBtnW = 92;
    const shopBtnW = 92;
    const logBtnX = W - 16 - logBtnW;
    const shopBtnX = logBtnX - 10 - shopBtnW;

    this._roundRect(ctx, shopBtnX, 62, shopBtnW, 28, 7);
    ctx.fillStyle = world.shopOpen ? 'rgba(255, 126, 61, 0.9)' : 'rgba(15, 13, 34, 0.76)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.45)';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('商店 (S)', shopBtnX + shopBtnW / 2, 76);
    this._addButton('toggle-shop', shopBtnX, 62, shopBtnW, 28);

    this._roundRect(ctx, logBtnX, 62, logBtnW, 28, 7);
    ctx.fillStyle = world.logOpen ? 'rgba(255, 126, 61, 0.9)' : 'rgba(15, 13, 34, 0.76)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.45)';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText('日志 (L)', logBtnX + logBtnW / 2, 76);
    ctx.textAlign = 'left';
    this._addButton('toggle-log', logBtnX, 62, logBtnW, 28);

    // Bottom operation prompt line
    let hint = '';
    if (world.state === 'idle') hint = '点击水面抛竿 / 空格抛竿';
    else if (world.state === 'casting') hint = '抛竿中……';
    else if (world.state === 'waiting') {
      hint = world.biteWindow > 0 ? '咬钩了！立即点击水面或按空格提竿！' : '等待咬钩……';
    } else if (world.state === 'fighting') {
      hint = '按住鼠标/空格收线，松开泄力！';
    } else if (world.state === 'caught') {
      hint = '点击继续';
    }

    if (hint) {
      ctx.font = `14px ${FONT_STACK}`;
      const hw = Math.max(240, ctx.measureText(hint).width + 44);
      this._roundRect(ctx, W / 2 - hw / 2, H - 36, hw, 26, 13);
      ctx.fillStyle = 'rgba(11, 9, 24, 0.76)';
      ctx.fill();
      ctx.fillStyle = world.state === 'waiting' && world.biteWindow > 0 ? '#ffd27d' : '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(hint, W / 2, H - 23);
      ctx.textAlign = 'left';
    }
  }

  _drawTensionAndProgress(ctx, world, W) {
    const barW = 420;
    const x = (W - barW) / 2;
    const y = 556;

    // Backing panel
    this._roundRect(ctx, x - 20, y - 26, barW + 40, 102, 12);
    ctx.fillStyle = 'rgba(11, 9, 24, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const tension = Math.max(0, Math.min(100, world.tension || 0));
    const line = CONFIG.lines[world.lineIndex] || CONFIG.lines[0];
    const snap = Math.max(60, Math.min(100, line.snapThreshold || 90));

    // Tension label
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold 13px ${FONT_STACK}`;
    ctx.fillText(`张力：${Math.round(tension)}%`, x, y - 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fca5a5';
    ctx.font = `12px ${FONT_STACK}`;
    ctx.fillText(`断线警戒：${snap}%`, x + barW, y - 10);
    ctx.textAlign = 'left';

    // Three-zone background (0-60 green, 60-85 yellow, 85-100 red)
    const barH = 20;
    ctx.save();
    this._roundRect(ctx, x, y, barW, barH, 6);
    ctx.clip();

    ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
    ctx.fillRect(x, y, barW * 0.6, barH);
    ctx.fillStyle = 'rgba(234, 179, 8, 0.38)';
    ctx.fillRect(x + barW * 0.6, y, barW * 0.25, barH);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
    ctx.fillRect(x + barW * 0.85, y, barW * 0.15, barH);

    // Current tension fill
    const fillW = (tension / 100) * barW;
    ctx.fillStyle = tension >= 85 ? '#ef4444' : tension >= 60 ? '#facc15' : '#22c55e';
    ctx.fillRect(x, y, fillW, barH);

    // Tick lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    for (const pct of [0.25, 0.5, 0.6, 0.75, 0.85]) {
      const tx = x + barW * pct;
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx, y + barH);
      ctx.stroke();
    }
    ctx.restore();

    // Outer border
    this._roundRect(ctx, x, y, barW, barH, 6);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Red snapThreshold warning line
    const snapX = x + (snap / 100) * barW;
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(snapX, y - 4);
    ctx.lineTo(snapX, y + barH + 4);
    ctx.stroke();

    // Reel progress bar
    const prog = Math.max(0, Math.min(100, world.reelProgress || 0));
    const py = y + 42;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `13px ${FONT_STACK}`;
    ctx.fillText('收线进度', x, py - 10);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(prog)}%`, x + barW, py - 10);
    ctx.textAlign = 'left';

    this._roundRect(ctx, x, py, barW, 14, 5);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();

    if (prog > 0) {
      ctx.save();
      this._roundRect(ctx, x, py, barW, 14, 5);
      ctx.clip();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x, py, (prog / 100) * barW, 14);
      ctx.restore();
    }
    this._roundRect(ctx, x, py, barW, 14, 5);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  _drawCaughtModal(ctx, world, W, H) {
    const fish = world.currentFish;
    const sp = fish.species;
    const mw = 400;
    const mh = 280;
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2 - 20;

    this._roundRect(ctx, mx, my, mw, mh, 16);
    ctx.fillStyle = 'rgba(15, 12, 34, 0.93)';
    ctx.fill();
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 24px ${FONT_STACK}`;
    ctx.fillText('钓到了！', W / 2, my + 36);

    this._drawFishSprite(ctx, W / 2, my + 92, sp, 1, 0, 1.3);

    const rarityColor = RARITY_COLORS[sp.rarity] || '#f8fafc';
    ctx.fillStyle = rarityColor;
    ctx.font = `bold 26px ${FONT_STACK}`;
    ctx.fillText(sp.name, W / 2, my + 148);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = `16px ${FONT_STACK}`;
    ctx.fillText(`重量：${Number(fish.kg).toFixed(2)} kg   ·   价值：${fish.value} 金币`, W / 2, my + 186);

    const bw = 180;
    const bh = 40;
    const bx = W / 2 - bw / 2;
    const by = my + 216;
    this._roundRect(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = '#ff7e3d';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 16px ${FONT_STACK}`;
    ctx.fillText('点击继续', W / 2, by + bh / 2);
    ctx.textAlign = 'left';

    this._addButton('continue', bx, by, bw, bh);
  }

  _drawLogPanel(ctx, world, W, H) {
    const pw = 380;
    const ph = 550;
    const px = W - pw - 16;
    const py = 104;

    this._roundRect(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = 'rgba(14, 11, 32, 0.93)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.fillText('今日渔获日志', px + 18, py + 28);

    // Close button
    this._roundRect(ctx, px + pw - 74, py + 14, 58, 28, 7);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `13px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('关闭', px + pw - 45, py + 28);
    ctx.textAlign = 'left';
    this._addButton('close-log', px + pw - 74, py + 14, 58, 28);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(px + 14, py + 52);
    ctx.lineTo(px + pw - 14, py + 52);
    ctx.stroke();

    // Entries (show up to 10 most recent entries using real indices)
    const log = world.log || [];
    if (log.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `14px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText('今日暂无渔获，快去抛竿吧！', px + pw / 2, py + 220);
      ctx.textAlign = 'left';
    } else {
      const maxRows = 10;
      const start = Math.max(0, log.length - maxRows);
      let rowY = py + 74;
      for (let i = log.length - 1; i >= start; i--) {
        const entry = log[i];
        this._roundRect(ctx, px + 14, rowY - 15, pw - 28, 34, 7);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fill();

        ctx.fillStyle = '#94a3b8';
        ctx.font = `12px ${FONT_STACK}`;
        ctx.fillText(entry.time || '', px + 22, rowY + 2);

        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold 13px ${FONT_STACK}`;
        ctx.fillText(entry.name, px + 68, rowY + 2);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `13px ${FONT_STACK}`;
        ctx.fillText(`${Number(entry.kg).toFixed(2)}kg`, px + 158, rowY + 2);

        ctx.fillStyle = '#ffd27d';
        ctx.fillText(`${entry.value}金币`, px + 222, rowY + 2);

        const bx = px + pw - 82;
        const by = rowY - 10;
        const bw = 58;
        const bh = 24;
        if (entry.sold) {
          ctx.fillStyle = '#64748b';
          ctx.font = `12px ${FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.fillText('已卖出', bx + bw / 2, by + bh / 2);
          ctx.textAlign = 'left';
        } else {
          this._roundRect(ctx, bx, by, bw, bh, 6);
          ctx.fillStyle = '#16a34a';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `12px ${FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.fillText('出售', bx + bw / 2, by + bh / 2);
          ctx.textAlign = 'left';
          this._addButton(`sell-${i}`, bx, by, bw, bh);
        }
        rowY += 39;
      }
    }

    // Footer
    const fy = py + ph - 76;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(px + 14, fy);
    ctx.lineTo(px + pw - 14, fy);
    ctx.stroke();

    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 15px ${FONT_STACK}`;
    ctx.fillText(`今日总价值：${world.dayValue} 金币`, px + 18, fy + 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `14px ${FONT_STACK}`;
    ctx.fillText(`渔获：${world.catchCount} 条`, px + 18, fy + 48);

    const sellAllX = px + pw - 126;
    const sellAllY = fy + 16;
    this._roundRect(ctx, sellAllX, sellAllY, 108, 38, 8);
    ctx.fillStyle = '#ff7e3d';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 14px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('一键全卖', sellAllX + 54, sellAllY + 19);
    ctx.textAlign = 'left';
    this._addButton('sell-all', sellAllX, sellAllY, 108, 38);
  }

  _drawShopPanel(ctx, world, W, H) {
    const pw = 760;
    const ph = 568;
    const px = (W - pw) / 2;
    const py = 96;

    this._roundRect(ctx, px, py, pw, ph, 16);
    ctx.fillStyle = 'rgba(14, 11, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 22px ${FONT_STACK}`;
    ctx.fillText('渔具商店', px + 22, py + 30);

    // Close button
    this._roundRect(ctx, px + pw - 96, py + 15, 76, 30, 8);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `13px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('关闭 (S)', px + pw - 58, py + 30);
    ctx.textAlign = 'left';
    this._addButton('close-shop', px + pw - 96, py + 15, 76, 30);

    // 3 columns: rods / lines / baits
    const sections = [
      {
        title: '鱼竿',
        kind: 'rod',
        items: CONFIG.rods,
        owned: world.ownedRods,
        activeIndex: world.rodIndex
      },
      {
        title: '鱼线',
        kind: 'line',
        items: CONFIG.lines,
        owned: world.ownedLines,
        activeIndex: world.lineIndex
      },
      {
        title: '鱼饵',
        kind: 'bait',
        items: CONFIG.baits,
        owned: world.ownedBaits,
        activeIndex: world.baitIndex
      }
    ];

    const colW = 228;
    const gap = 16;
    const startX = px + 22;
    const colTop = py + 58;

    for (let c = 0; c < sections.length; c++) {
      const sec = sections[c];
      const cx = startX + c * (colW + gap);

      ctx.fillStyle = '#f8c49a';
      ctx.font = `bold 15px ${FONT_STACK}`;
      ctx.fillText(sec.title, cx, colTop + 10);

      let iy = colTop + 28;
      for (let i = 0; i < sec.items.length; i++) {
        const item = sec.items[i];
        const isOwned = sec.owned && sec.owned.has(i);
        const isEquipped = sec.activeIndex === i;

        this._roundRect(ctx, cx, iy, colW, 86, 9);
        ctx.fillStyle = isEquipped ? 'rgba(255, 126, 61, 0.18)' : 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = isEquipped ? '#ff7e3d' : 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold 14px ${FONT_STACK}`;
        ctx.fillText(item.name, cx + 10, iy + 18);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `12px ${FONT_STACK}`;
        ctx.fillText(item.desc, cx + 10, iy + 40);

        // Status / Price on left, Action button on right
        ctx.fillStyle = isEquipped ? '#ffd27d' : isOwned ? '#5eead4' : '#fbbf24';
        ctx.font = `12px ${FONT_STACK}`;
        const statusText = isEquipped ? '使用中' : isOwned ? '已拥有' : `${item.price} 金币`;
        ctx.fillText(statusText, cx + 10, iy + 68);

        const bx = cx + colW - 72;
        const by = iy + 55;
        const bw = 62;
        const bh = 24;
        if (isEquipped) {
          this._roundRect(ctx, bx, by, bw, bh, 6);
          ctx.fillStyle = 'rgba(255, 210, 125, 0.25)';
          ctx.fill();
          ctx.fillStyle = '#ffd27d';
          ctx.textAlign = 'center';
          ctx.fillText('已装备', bx + bw / 2, by + bh / 2);
          ctx.textAlign = 'left';
        } else {
          const canAfford = isOwned || world.coins >= item.price;
          this._roundRect(ctx, bx, by, bw, bh, 6);
          ctx.fillStyle = isOwned ? '#2563eb' : canAfford ? '#ff7e3d' : '#475569';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(isOwned ? '装备' : '购买', bx + bw / 2, by + bh / 2);
          ctx.textAlign = 'left';
          this._addButton(`buy-${sec.kind}-${i}`, bx, by, bw, bh);
        }

        iy += 94;
      }
    }

    // Spot unlock section below
    const spotSecY = py + 392;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(px + 22, spotSecY - 12);
    ctx.lineTo(px + pw - 22, spotSecY - 12);
    ctx.stroke();

    ctx.fillStyle = '#f8c49a';
    ctx.font = `bold 15px ${FONT_STACK}`;
    ctx.fillText('钓点解锁', px + 22, spotSecY + 6);

    const spotW = 228;
    for (let i = 0; i < CONFIG.spots.length; i++) {
      const sp = CONFIG.spots[i];
      const unlocked = world.ownedSpots && world.ownedSpots.has(i);
      const sx = startX + i * (spotW + gap);
      const sy = spotSecY + 24;

      this._roundRect(ctx, sx, sy, spotW, 74, 9);
      ctx.fillStyle = unlocked ? 'rgba(94, 234, 212, 0.08)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = unlocked ? 'rgba(94, 234, 212, 0.35)' : 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = `bold 14px ${FONT_STACK}`;
      ctx.fillText(sp.name, sx + 10, sy + 18);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `12px ${FONT_STACK}`;
      ctx.fillText(sp.desc, sx + 10, sy + 38);

      if (unlocked) {
        ctx.fillStyle = '#5eead4';
        ctx.fillText('已解锁', sx + 10, sy + 58);
      } else {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`解锁：${sp.unlockCost} 金币`, sx + 10, sy + 58);

        const bx = sx + spotW - 72;
        const by = sy + 44;
        const bw = 62;
        const bh = 24;
        this._roundRect(ctx, bx, by, bw, bh, 6);
        ctx.fillStyle = world.coins >= sp.unlockCost ? '#16a34a' : '#475569';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText('解锁', bx + bw / 2, by + bh / 2);
        ctx.textAlign = 'left';
        this._addButton(`unlock-spot-${i}`, bx, by, bw, bh);
      }
    }

    // Bottom footer
    const footY = py + ph - 32;
    this._drawCoinIcon(ctx, px + 32, footY, 9);
    ctx.fillStyle = '#ffd27d';
    ctx.font = `bold 16px ${FONT_STACK}`;
    ctx.fillText(`金币：${world.coins}`, px + 48, footY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `14px ${FONT_STACK}`;
    ctx.fillText('按 S 或点击右上角关闭商店', px + pw - 22, footY);
    ctx.textAlign = 'left';
  }

  _drawMessage(ctx, world, W) {
    const alpha = Math.max(0, Math.min(1, world.messageTimer * 1.5));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 20px ${FONT_STACK}`;
    const mw = Math.max(220, ctx.measureText(world.message).width + 52);
    const mx = (W - mw) / 2;
    const my = 114;

    this._roundRect(ctx, mx, my, mw, 42, 12);
    ctx.fillStyle = 'rgba(11, 9, 24, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffd27d';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, my + 21);
    ctx.restore();
  }
}
