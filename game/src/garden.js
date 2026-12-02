// SUNPATCH rules: the state of one garden and everything that happens in it.
// Beds hold soil moisture and at most one crop; crops grow only in wet soil,
// ripen, wait, wilt and die on their own schedules; pests nibble; days end,
// quotas are judged, and the moisture left in the soil carries overnight.

import {
  CROPS, CROP_ORDER, DAY_SECONDS, FAIR_DAYS, GROWTH_WET_FLOOR, SEASON_DAYS,
  START_ENERGY, WATER_PER_POUR, quotaFor,
} from './config.js';
import { makeRng, range } from './random.js';

export const BED_COUNT = 12;

/** A fresh bed: bare soil at a given moisture. */
export function makeBed(moisture = 30) {
  return { moisture, crop: null, pest: null };
}

/** A freshly sown crop. Growth is counted in points; target is a full size. */
export function makeCrop(type) {
  const spec = CROPS[type];
  return {
    type, growth: 0, target: 100, health: 100, ripeAge: 0,
    // Points a second of wet soil adds. A "growth day" is shorter than the
    // daylight day (0.62 of it), so a crop sown at dawn ripens with picking
    // time to spare the day it is due — and the four schedules stay distinct.
    rate: 100 / (spec.growDays * DAY_SECONDS * 0.62),
  };
}

/** Where a crop stands: seed, sprout, bud, growing, ripe or wilting. */
export function stageOf(crop) {
  if (!crop) return 'empty';
  const f = crop.growth / crop.target;
  if (crop.ripeAge > CROPS[crop.type].wiltSeconds) return 'wilting';
  if (f >= 1) return 'ripe';
  if (f === 0) return 'seed';
  if (f < 0.32) return 'sprout';
  if (f < 0.62) return 'bud';
  return 'growing';
}

/** True while a ripe crop is inside its prime picking window (peppers pay double). */
export function isPrime(crop) {
  return Boolean(CROPS[crop.type].prime) && stageOf(crop) === 'ripe'
    && crop.ripeAge <= CROPS[crop.type].wiltSeconds * 0.4;
}

export class Garden {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.phase = 'title'; // title | play | dusk | over
    this.day = 1;
    this.dayClock = DAY_SECONDS;
    this.energy = START_ENERGY;
    this.score = 0;
    this.coins = 0;
    this.beds = Array.from({ length: BED_COUNT }, () => makeBed(30));
    this.seeds = {};
    for (const type of CROP_ORDER) this.seeds[type] = CROPS[type].seedStock;
    this.basket = {};
    for (const type of CROP_ORDER) this.basket[type] = 0;
    this.harvestedToday = 0;
    this.harvestedTotal = 0;
    this.bestCombo = 0;
    this.combo = 0;
    this.comboClock = 0;
    this.tool = 'water';
    this.seedType = 'radish';
    this.pestClock = 7;
    this.deadNote = null;
    this.deadClock = 0;
    this.dayResults = []; // one bool per finished day: was its quota met?
    this.duskClock = 0;
    this.duskReport = null;
    this.fx = []; // floating score notes and splash particles, drawn by render
    this.seasonComplete = false;
  }

  quota() { return quotaFor(this.day); }

  note(x, y, text, colour = '#fff6c9') {
    this.fx.push({ kind: 'note', x, y, text, colour, t: 0, life: 1.4 });
  }

  splash(x, y, colour = '#7ec8f7') {
    for (let i = 0; i < 10; i += 1) {
      this.fx.push({
        kind: 'drop', x, y, vx: range(this.rng, -50, 50), vy: range(this.rng, -130, -30),
        colour, t: 0, life: range(this.rng, 0.3, 0.55),
      });
    }
  }

  /** Sow the selected seed in a bed, if the sack still holds one. */
  plant(index) {
    const bed = this.beds[index];
    if (!bed || bed.crop || this.seeds[this.seedType] <= 0) return false;
    bed.crop = makeCrop(this.seedType);
    this.seeds[this.seedType] -= 1;
    return true;
  }

  /** Pour the watering can over a bed. */
  water(index) {
    const bed = this.beds[index];
    if (!bed) return false;
    bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
    return true;
  }

  /** Pick a ripe crop into the basket; returns the coins it paid, or 0. */
  harvest(index) {
    const bed = this.beds[index];
    if (!bed || !bed.crop) return 0;
    const stage = stageOf(bed.crop);
    if (stage !== 'ripe' && stage !== 'wilting') return 0;
    const crop = bed.crop;
    const spec = CROPS[crop.type];
    let pay = spec.value;
    if (stageOf(crop) === 'wilting') pay = Math.ceil(pay / 2);
    if (isPrime(crop)) pay *= 2;
    const fair = FAIR_DAYS[this.day];
    if (fair && fair.crop === crop.type) pay *= 2;
    this.combo = this.comboClock > 0 ? this.combo + 1 : 1;
    this.comboClock = 4;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    pay = Math.round(pay * (1 + 0.25 * (this.combo - 1)));
    this.coins += pay;
    this.score += pay * 10;
    this.basket[crop.type] += 1;
    this.harvestedToday += 1;
    this.harvestedTotal += 1;
    if (this.rng() < 0.35) this.seeds[crop.type] += 1; // a picked crop drops a seed
    bed.crop = null;
    return pay;
  }

  /** Shoo the pest off a bed; returns true when there was one. */
  shoo(index) {
    const bed = this.beds[index];
    if (!bed || !bed.pest) return false;
    bed.pest = null;
    return true;
  }

  /** Apply the hand's current tool to a bed; pests are shooed by any touch. */
  applyTool(index, at) {
    if (this.phase !== 'play') return null;
    if (this.shoo(index)) return 'shoo';
    if (this.tool === 'seed') return this.plant(index) ? 'plant' : null;
    if (this.tool === 'water') { this.water(index); this.splash(at.x, at.y); return 'water'; }
    if (this.tool === 'harvest') {
      const pay = this.harvest(index);
      if (pay > 0) this.note(at.x, at.y - 18, `+${pay}`, '#ffe066');
      return pay > 0 ? 'harvest' : null;
    }
    return null;
  }

  /** Advance the whole garden by dt seconds of daylight. */
  update(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < f.life);
    if (this.deadClock > 0) this.deadClock -= dt;
    if (this.phase === 'dusk') {
      this.duskClock -= dt;
      if (this.duskClock <= 0) this.startNextDay();
      return;
    }
    if (this.phase !== 'play') return;

    this.dayClock -= dt;
    if (this.comboClock > 0) { this.comboClock -= dt; if (this.comboClock <= 0) this.combo = 0; }
    this.updateBeds(dt);
    this.updatePests(dt);
    if (this.dayClock <= 0) this.endDay();
    if (this.energy <= 0) { this.phase = 'over'; }
  }

  updateBeds(dt) {
    for (const bed of this.beds) {
      const crop = bed.crop;
      const thirst = crop ? CROPS[crop.type].thirst : 0.55;
      bed.moisture = Math.max(0, bed.moisture - dt * (100 / (DAY_SECONDS * 1.5)) * thirst);
      if (!crop) continue;
      const stage = stageOf(crop);
      if (stage === 'ripe' || stage === 'wilting') {
        crop.ripeAge += dt;
        if (crop.ripeAge > CROPS[crop.type].wiltSeconds * 2) this.killCrop(bed, 'wilted away');
      } else if (bed.moisture > GROWTH_WET_FLOOR) {
        crop.growth = Math.min(crop.target, crop.growth + crop.rate * dt);
      }
      if (bed.pest) {
        crop.health -= dt * 4;
        if (crop.health <= 0) this.killCrop(bed, 'nibbled away');
      }
    }
  }

  killCrop(bed, why) {
    bed.crop = null;
    bed.pest = null;
    this.energy -= 1;
    this.deadNote = why; // render shows this as a brief banner over the beds
    this.deadClock = 2.5;
  }

  updatePests(dt) {
    this.pestClock -= dt;
    if (this.pestClock > 0) return;
    this.pestClock = range(this.rng, 10, 20);
    if (this.beds.filter((b) => b.pest).length >= 2) return; // never a swarm
    const grown = this.beds.filter((b) => b.crop && !b.pest && stageOf(b.crop) !== 'seed');
    if (grown.length === 0) return;
    const bed = grown[Math.floor(this.rng() * grown.length)];
    bed.pest = { kind: this.rng() < 0.5 ? 'snail' : 'aphid', wobble: range(this.rng, 0, 6) };
  }

  /** Dusk: judge the day's quota, then hold the report until dawn. */
  endDay() {
    const met = this.harvestedToday >= this.quota();
    this.dayResults[this.day - 1] = met;
    if (met) {
      const bonus = 5 + this.day;
      this.coins += bonus;
      this.score += bonus * 10 + 100;
      this.duskReport = { met, bonus, lost: 0 };
    } else {
      this.energy -= 1;
      this.duskReport = { met, bonus: 0, lost: 1 };
    }
    this.phase = 'dusk';
    this.duskClock = 3.2;
  }

  /** Dawn: soil keeps over half its water, seeds are restocked, clocks reset. */
  startNextDay() {
    if (this.energy <= 0) { this.phase = 'over'; return; }
    if (this.day >= SEASON_DAYS) { this.seasonComplete = true; this.phase = 'over'; return; }
    this.day += 1;
    this.dayClock = DAY_SECONDS;
    this.harvestedToday = 0;
    this.combo = 0;
    this.comboClock = 0;
    for (const bed of this.beds) bed.moisture = Math.round(bed.moisture * 0.55);
    this.seeds.radish += 2;
    this.seeds.marigold += 1;
    if (this.day % 2 === 0) this.seeds.pepper += 1;
    if (this.day % 3 === 0) this.seeds.moonmelon += 1;
    this.phase = 'play';
  }
}
