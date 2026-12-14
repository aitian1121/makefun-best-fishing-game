import { CONFIG } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RARITY_WEIGHTS = {
  common: 50,
  uncommon: 28,
  rare: 15,
  epic: 7,
};

export class FishingWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = mulberry32(seed);

    this.state = 'title';
    this.shopOpen = false;
    this.logOpen = false;

    this.coins = 50;
    this.catchCount = 0;
    this.dayValue = 0;
    this.log = [];

    this.currentFish = null;
    this.tension = 0;
    this.reelProgress = 0;
    this.bobber = { x: 250, y: 300, depth: 0 };
    this.message = '';
    this.messageTimer = 0;

    this.rodIndex = 0;
    this.lineIndex = 0;
    this.baitIndex = 0;
    this.spotIndex = 0;
    this.timeIndex = 1;

    this.ownedRods = new Set([0]);
    this.ownedLines = new Set([0]);
    this.ownedBaits = new Set([0]);
    this.ownedSpots = new Set([0]);

    this.biteTimer = 0;
    this.biteWindow = 0;
    this.fightFish = { x: 760, dir: 1 };

    this.holding = false;
    this.castFrom = { x: 250, y: 300 };
    this.castTarget = { x: 760, y: 520 };
    this.castT = 0;
    this.bobberTime = 0;
    this.bobberBaseY = 520;
    this.escapeTimer = 0;
  }

  startGame() {
    this.state = 'idle';
    this.message = '点击水面抛竿';
    this.messageTimer = 3;
  }

  pickFish() {
    const spotId = CONFIG.spots[this.spotIndex].id;
    const timeId = CONFIG.times[this.timeIndex].id;
    const bait = CONFIG.baits[this.baitIndex];

    let candidates = CONFIG.fishSpecies.filter(
      (f) => f.spots.includes(spotId) && f.times.includes(timeId)
    );
    if (candidates.length === 0) {
      candidates = CONFIG.fishSpecies;
    }

    const bonus = bait.rareBonus || 0;
    const weights = candidates.map((f) => {
      let w = RARITY_WEIGHTS[f.rarity] ?? 20;
      if (f.rarity === 'common') {
        w = Math.max(10, w - bonus * 100);
      } else if (f.rarity === 'uncommon') {
        w = w + bonus * 20;
      } else if (f.rarity === 'rare') {
        w = w + bonus * 55;
      } else if (f.rarity === 'epic') {
        w = w + bonus * 35;
      }
      return w;
    });

    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = this.rng() * total;
    let species = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        species = candidates[i];
        break;
      }
    }

    const rawKg = species.minKg + this.rng() * (species.maxKg - species.minKg);
    const kg = Math.round(rawKg * 10) / 10;
    const value = Math.round(kg * species.baseValue);

    return {
      species,
      kg,
      value,
      fight: species.fightStrength,
      dir: this.rng() < 0.5 ? -1 : 1,
    };
  }

  cast(x, y) {
    if (this.state !== 'idle') return false;

    const rod = CONFIG.rods[this.rodIndex];
    const fromX = 250;
    const fromY = 300;

    let tx = Math.max(120, Math.min(1160, x));
    let ty = Math.max(380, Math.min(640, y));

    const maxDist = 560 * rod.castDistance;
    const dx = tx - fromX;
    const dy = ty - fromY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxDist && dist > 0) {
      const scale = maxDist / dist;
      tx = fromX + dx * scale;
      ty = fromY + dy * scale;
      tx = Math.max(120, Math.min(1160, tx));
      ty = Math.max(380, Math.min(640, ty));
    }

    this.castFrom = { x: fromX, y: fromY };
    this.castTarget = { x: tx, y: ty };
    this.castT = 0;
    this.bobber = { x: fromX, y: fromY, depth: 0 };
    this.biteWindow = 0;
    this.escapeTimer = 0;
    this.currentFish = null;
    this.state = 'casting';
    return true;
  }

  update(dt) {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) {
        this.messageTimer = 0;
        this.message = '';
      }
    }

    if (this.state === 'casting') {
      this.castT += dt * 1.4;
      if (this.castT >= 1) {
        this.castT = 1;
        this.bobber.x = this.castTarget.x;
        this.bobber.y = this.castTarget.y;
        this.bobber.depth = 0;
        this.bobberBaseY = this.castTarget.y;
        this.bobberTime = 0;
        this.state = 'waiting';
        const bait = CONFIG.baits[this.baitIndex];
        this.biteTimer = (2 + this.rng() * 6) * bait.biteSpeed;
        this.biteWindow = 0;
        this.currentFish = this.pickFish();
      } else {
        const t = this.castT;
        this.bobber.x =
          this.castFrom.x + (this.castTarget.x - this.castFrom.x) * t;
        const linearY =
          this.castFrom.y + (this.castTarget.y - this.castFrom.y) * t;
        const arc = 480 * t * (1 - t);
        this.bobber.y = linearY - arc;
        this.bobber.depth = 0;
      }
      return;
    }

    if (this.state === 'waiting') {
      this.bobberTime += dt;
      if (this.biteTimer > 0) {
        this.bobber.y = this.bobberBaseY + Math.sin(this.bobberTime * 3.2) * 2.5;
        this.bobber.depth = 0;
        this.biteTimer -= dt;
        if (this.biteTimer <= 0) {
          this.biteTimer = 0;
          this.biteWindow = 3;
          this.message = '咬钩了！快提竿！';
          this.messageTimer = 3;
          this.bobber.depth = 1;
        }
      } else {
        this.bobber.y =
          this.bobberBaseY + 6 + Math.sin(this.bobberTime * 18) * 3;
        this.bobber.depth = 1;
        this.biteWindow -= dt;
        if (this.biteWindow <= 0) {
          this.biteWindow = 0;
          this.currentFish = null;
          this.bobber.depth = 0;
          this.state = 'idle';
          this.message = '鱼跑了……';
          this.messageTimer = 2.5;
        }
      }
      return;
    }

    if (this.state === 'fighting') {
      if (this.holding) {
        this.tension += dt * 38;
        this.reelProgress += dt * 16;
      } else {
        this.tension -= dt * 30;
        this.reelProgress = Math.max(0, this.reelProgress - dt * 5);
      }

      const fightStrength = this.currentFish ? this.currentFish.fight : 2;
      this.fightFish.x += this.fightFish.dir * fightStrength * 40 * dt;

      if (this.fightFish.x <= 160) {
        this.fightFish.x = 160;
        this.fightFish.dir = 1;
        this.tension += 12;
      } else if (this.fightFish.x >= 1120) {
        this.fightFish.x = 1120;
        this.fightFish.dir = -1;
        this.tension += 12;
      }
      this.bobber.x = this.fightFish.x;
      this.bobber.depth = 1;

      const line = CONFIG.lines[this.lineIndex];
      if (this.tension >= line.snapThreshold) {
        this.tension = line.snapThreshold;
        this.currentFish = null;
        this.holding = false;
        this.bobber.depth = 0;
        this.state = 'idle';
        this.message = '线断了！鱼跑了……';
        this.messageTimer = 2.5;
        return;
      }

      if (this.tension < 0) {
        this.tension = 0;
      }

      if (this.tension <= 6 && this.reelProgress < 100) {
        this.escapeTimer += dt;
        if (this.escapeTimer > 1.2) {
          this.escapeTimer = 0;
          this.currentFish = null;
          this.holding = false;
          this.bobber.depth = 0;
          this.state = 'idle';
          this.message = '鱼脱钩了……';
          this.messageTimer = 2.5;
          return;
        }
      } else {
        this.escapeTimer = 0;
      }

      if (this.reelProgress >= 100) {
        this.reelProgress = 100;
        const fish = this.currentFish;
        const name = fish.species.name;
        const kg = fish.kg;
        const value = fish.value;
        const timeName = CONFIG.times[this.timeIndex].name;

        this.catchCount += 1;
        this.dayValue += value;
        this.log.unshift({
          time: timeName,
          name,
          kg,
          value,
          sold: false,
        });

        this.holding = false;
        this.bobber.depth = 0;
        this.state = 'caught';
        this.message = `钓到了${name}！${kg}kg，价值 ${value} 金币`;
        this.messageTimer = 4;
      }
    }
  }

  primaryAction() {
    if (this.state === 'title') {
      this.startGame();
      return;
    }
    if (this.state === 'waiting' && this.biteWindow > 0) {
      this.state = 'fighting';
      this.tension = 30;
      this.reelProgress = 5;
      this.escapeTimer = 0;
      this.biteWindow = 0;
      this.fightFish = {
        x: this.bobber.x,
        dir: this.rng() < 0.5 ? -1 : 1,
      };
      this.message = '';
      this.messageTimer = 0;
      return;
    }
    if (this.state === 'caught') {
      this.state = 'idle';
      this.currentFish = null;
      this.message = '';
      this.messageTimer = 0;
    }
  }

  toggleShop() {
    this.shopOpen = !this.shopOpen;
    if (this.shopOpen) {
      this.logOpen = false;
    }
  }

  toggleLog() {
    this.logOpen = !this.logOpen;
    if (this.logOpen) {
      this.shopOpen = false;
    }
  }

  sellFish(index) {
    if (index < 0 || index >= this.log.length) return false;
    const item = this.log[index];
    if (item.sold) return false;
    item.sold = true;
    this.coins += item.value;
    return true;
  }

  sellAll() {
    let earned = 0;
    for (const item of this.log) {
      if (!item.sold) {
        item.sold = true;
        earned += item.value;
      }
    }
    this.coins += earned;
    return earned;
  }

  buyItem(kind, id) {
    let list;
    let owned;
    let indexKey;

    if (kind === 'rod') {
      list = CONFIG.rods;
      owned = this.ownedRods;
      indexKey = 'rodIndex';
    } else if (kind === 'line') {
      list = CONFIG.lines;
      owned = this.ownedLines;
      indexKey = 'lineIndex';
    } else if (kind === 'bait') {
      list = CONFIG.baits;
      owned = this.ownedBaits;
      indexKey = 'baitIndex';
    } else {
      return false;
    }

    const idx =
      typeof id === 'number' ? id : list.findIndex((item) => item.id === id);
    if (idx < 0 || idx >= list.length) return false;

    if (owned.has(idx)) {
      this[indexKey] = idx;
      return true;
    }

    const item = list[idx];
    if (this.coins < item.price) return false;

    this.coins -= item.price;
    owned.add(idx);
    this[indexKey] = idx;
    return true;
  }

  setSpot(i) {
    if (i < 0 || i >= CONFIG.spots.length) return false;
    if (!this.ownedSpots.has(i)) return false;
    this.spotIndex = i;
    return true;
  }

  setTime(i) {
    if (i < 0 || i >= CONFIG.times.length) return false;
    this.timeIndex = i;
    return true;
  }

  buySpot(i) {
    if (i < 0 || i >= CONFIG.spots.length) return false;
    if (this.ownedSpots.has(i)) {
      this.spotIndex = i;
      return true;
    }
    const cost = CONFIG.spots[i].unlockCost;
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.ownedSpots.add(i);
    this.spotIndex = i;
    return true;
  }

  setShotMode(shot) {
    this.rng = mulberry32(42);
    this.shopOpen = false;
    this.logOpen = false;
    this.holding = false;
    this.message = '';
    this.messageTimer = 0;
    this.escapeTimer = 0;
    this.biteWindow = 0;

    if (shot === 'cast') {
      this.state = 'waiting';
      this.bobber = { x: 760, y: 520, depth: 0 };
      this.bobberBaseY = 520;
      this.biteTimer = 99;
      this.currentFish = this.pickFish();
      this.coins = 50;
      this.catchCount = 0;
      this.dayValue = 0;
      this.log = [];
      return;
    }

    if (shot === 'fight') {
      this.state = 'fighting';
      this.bobber = { x: 760, y: 500, depth: 1 };
      this.bobberBaseY = 500;
      const koi =
        CONFIG.fishSpecies.find((f) => f.id === 'koi_king') ||
        CONFIG.fishSpecies[CONFIG.fishSpecies.length - 1];
      this.currentFish = {
        species: koi,
        kg: 5.4,
        value: Math.round(5.4 * koi.baseValue),
        fight: koi.fightStrength,
        dir: 1,
      };
      this.tension = 68;
      this.reelProgress = 55;
      this.fightFish = { x: 760, dir: 1 };
      this.catchCount = 3;
      this.dayValue = 86;
      this.log = [
        { time: '黄昏', name: '赤尾鲈', kg: 1.8, value: 36, sold: false },
        { time: '黄昏', name: '金鳞鲤', kg: 2.0, value: 28, sold: false },
        { time: '清晨', name: '青石鲫', kg: 1.1, value: 22, sold: true },
      ];
      return;
    }

    if (shot === 'log') {
      this.state = 'idle';
      this.catchCount = 5;
      this.dayValue = 142;
      this.log = [
        { time: '黄昏', name: '银刀鱼', kg: 1.6, value: 38, sold: false },
        { time: '黄昏', name: '荷叶鳅', kg: 0.9, value: 22, sold: false },
        { time: '清晨', name: '赤尾鲈', kg: 1.5, value: 30, sold: false },
        { time: '夜晚', name: '月光鳝', kg: 1.4, value: 32, sold: false },
        { time: '清晨', name: '青石鲫', kg: 1.0, value: 20, sold: true },
      ];
      this.logOpen = true;
      return;
    }

    if (shot === 'shop') {
      this.state = 'idle';
      this.coins = 320;
      this.catchCount = 7;
      this.dayValue = 210;
      this.log = [
        { time: '黄昏', name: '墨龙鲶', kg: 3.2, value: 64, sold: true },
        { time: '黄昏', name: '银刀鱼', kg: 1.5, value: 36, sold: true },
        { time: '黄昏', name: '赤尾鲈', kg: 1.4, value: 28, sold: false },
        { time: '清晨', name: '金鳞鲤', kg: 1.8, value: 25, sold: true },
        { time: '夜晚', name: '月光鳝', kg: 1.1, value: 25, sold: true },
        { time: '清晨', name: '荷叶鳅', kg: 0.8, value: 18, sold: true },
        { time: '清晨', name: '青石鲫', kg: 0.7, value: 14, sold: true },
      ];
      this.shopOpen = true;
    }
  }
}
