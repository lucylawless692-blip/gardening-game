// SUNPATCH screenshot scenes: deterministic gardens built from a seed, so
// the maker's screenshots are real renders of the game's own code.
//   ?shot=title&seed=7    the title over a thriving garden
//   ?shot=plant&seed=7    day 3: sowing, sprouts and buds, seed in hand
//   ?shot=tend&seed=7     day 7: every growth stage, a pest, the can in hand
//   ?shot=over&seed=7     the season's end, with its final score

import { Garden, makeCrop } from './garden.js';

/** Put a crop of a type at an exact growth fraction in a bed. */
function sow(garden, index, type, fraction, moisture, ripeAge = 0) {
  const bed = garden.beds[index];
  bed.moisture = moisture;
  bed.crop = makeCrop(type);
  bed.crop.growth = bed.crop.target * fraction;
  bed.crop.ripeAge = ripeAge;
}

/** A garden dressed for its portrait: returns { garden, mouse }. */
export function buildShotScene(name, seed) {
  const garden = new Garden(seed);
  const mouse = { x: 600, y: 300, down: false };

  if (name === 'plant') {
    garden.phase = 'play';
    garden.day = 3;
    garden.dayClock = 26;
    garden.score = 1240;
    garden.coins = 21;
    garden.harvestedToday = 1;
    garden.dayResults = [true, true];
    garden.seeds = { radish: 4, marigold: 3, pepper: 2, moonmelon: 2 };
    garden.basket = { radish: 2, marigold: 0, pepper: 0, moonmelon: 0 };
    garden.tool = 'seed';
    garden.seedType = 'marigold';
    sow(garden, 0, 'radish', 1, 62, 2);        // ripe, ready to pick
    sow(garden, 1, 'marigold', 0.45, 74);      // bud
    sow(garden, 2, 'radish', 0.15, 38);        // sprout, thirsty soil
    sow(garden, 4, 'pepper', 0.7, 81);         // growing
    sow(garden, 5, 'moonmelon', 0.3, 90);      // bud on wet soil
    sow(garden, 8, 'marigold', 0, 55);         // just sown
    garden.beds[3].moisture = 48;
    garden.beds[6].moisture = 22;
    garden.beds[9].moisture = 66;
    mouse.x = 575; mouse.y = 285; // the seed packet hovers over bed 6
    return { garden, mouse };
  }

  if (name === 'tend') {
    garden.phase = 'play';
    garden.day = 7;
    garden.dayClock = 19;
    garden.score = 8640;
    garden.coins = 132;
    garden.energy = 4;
    garden.harvestedToday = 4;
    garden.harvestedTotal = 23;
    garden.bestCombo = 3;
    garden.combo = 3;
    garden.comboClock = 3;
    garden.dayResults = [true, true, false, true, true, true];
    garden.seeds = { radish: 3, marigold: 2, pepper: 1, moonmelon: 1 };
    garden.basket = { radish: 9, marigold: 7, pepper: 4, moonmelon: 3 };
    garden.tool = 'water';
    sow(garden, 0, 'moonmelon', 1, 58, 4);     // ripe melon
    sow(garden, 1, 'pepper', 1, 70, 1);        // ripe, in its prime window
    sow(garden, 2, 'marigold', 1, 44, 20);     // wilting — pick it soon
    sow(garden, 3, 'radish', 0.2, 30);         // sprout
    sow(garden, 4, 'pepper', 0.55, 76);        // bud
    sow(garden, 5, 'moonmelon', 0.8, 88);      // growing on wet soil
    sow(garden, 6, 'marigold', 0, 52);         // seed, just sown
    sow(garden, 7, 'radish', 1, 64, 3);        // ripe radish
    sow(garden, 8, 'pepper', 0.35, 41);        // sprout
    sow(garden, 9, 'marigold', 0.85, 69);      // nearly there
    sow(garden, 10, 'moonmelon', 0.5, 93);     // bud
    garden.beds[5].pest = { kind: 'snail', wobble: 1.5 };
    garden.splash(820, 160);
    garden.note(1065, 120, '+52', '#ffe066');
    mouse.x = 818; mouse.y = 148; mouse.down = true; // the can pours over bed 3
    return { garden, mouse };
  }

  if (name === 'over') {
    garden.phase = 'over';
    garden.day = 10;
    garden.energy = 0;
    garden.score = 19750;
    garden.coins = 268;
    garden.harvestedTotal = 41;
    garden.bestCombo = 5;
    garden.dayResults = [true, true, false, true, true, true, false, true, true];
    garden.basket = { radish: 14, marigold: 12, pepper: 9, moonmelon: 6 };
    sow(garden, 0, 'marigold', 1, 40, 25);
    sow(garden, 2, 'pepper', 0.7, 35);
    sow(garden, 5, 'moonmelon', 1, 48, 30);
    sow(garden, 7, 'radish', 0.25, 28);
    sow(garden, 9, 'marigold', 0.55, 33);
    mouse.x = 1140; mouse.y = 700;
    return { garden, mouse };
  }

  // title: a thriving garden behind the name of the game.
  garden.phase = 'title';
  garden.day = 5;
  garden.score = 3200;
  garden.coins = 47;
  garden.dayResults = [true, true, true, true];
  garden.basket = { radish: 4, marigold: 3, pepper: 1, moonmelon: 0 };
  garden.tool = 'water';
  sow(garden, 0, 'marigold', 1, 66, 2);
  sow(garden, 1, 'radish', 0.5, 58);
  sow(garden, 2, 'moonmelon', 0.75, 84);
  sow(garden, 4, 'pepper', 1, 71, 1);
  sow(garden, 5, 'marigold', 0.3, 49);
  sow(garden, 6, 'radish', 1, 62, 5);
  sow(garden, 8, 'moonmelon', 0.45, 90);
  sow(garden, 9, 'pepper', 0.6, 55);
  mouse.x = 1140; mouse.y = 700; // the can rests in the corner, out of the title's way
  return { garden, mouse };
}
