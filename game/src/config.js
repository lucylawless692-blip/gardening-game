// SUNPATCH — tuning table: canvas, crops, seasons, quotas.
// Every number the rules of the garden run on lives here, so the rest of the
// code reads as plain gardening.

export const VIEW_W = 1200;
export const VIEW_H = 750;

export const DAY_SECONDS = 40;      // one day of daylight, in real seconds
export const SEASON_DAYS = 12;      // a season is twelve days, then it rests
export const START_ENERGY = 5;      // suns in the corner; lose them all and the season ends
export const WATER_PER_POUR = 46;   // moisture one watering-can pour adds to a bed
export const GROWTH_WET_FLOOR = 20; // soil drier than this grows nothing

// The four crops. They pay off on different schedules on purpose: a radish is
// ready tomorrow, a moonmelon takes four watered days and most of the can.
// thirst scales how fast the bed dries; wiltSeconds is how long a ripe crop
// waits to be picked before it starts to wilt.
export const CROP_ORDER = ['radish', 'marigold', 'pepper', 'moonmelon'];
export const CROPS = {
  radish: {
    name: 'Pip Radish', short: 'Radish', seedStock: 6, growDays: 1, thirst: 0.9,
    value: 6, wiltSeconds: 18, hue: '#e5567c', leaf: '#3f9e4d',
  },
  marigold: {
    name: 'Sunpetal', short: 'Sunpetal', seedStock: 4, growDays: 2, thirst: 1.1,
    value: 14, wiltSeconds: 18, hue: '#f59b23', leaf: '#4aa653',
  },
  pepper: {
    name: 'Ember Pepper', short: 'Pepper', seedStock: 3, growDays: 3, thirst: 1.3,
    value: 26, wiltSeconds: 12, hue: '#e2483d', leaf: '#3c8a44', prime: true,
  },
  moonmelon: {
    name: 'Moonmelon', short: 'Moonmelon', seedStock: 2, growDays: 4, thirst: 1.6,
    value: 48, wiltSeconds: 22, hue: '#7fb6d9', leaf: '#57a773',
  },
};

// Four stretches of three days each; the calendar strip paints them in these
// colours and the fair days double one crop's price at market.
export const SEASONS = [
  { name: 'Spring', days: [1, 2, 3], sky: '#aee3f5', grass: '#7ec850', band: '#8fd07a' },
  { name: 'Summer', days: [4, 5, 6], sky: '#ffe9a8', grass: '#69bd45', band: '#f2c94c' },
  { name: 'Emberfall', days: [7, 8, 9], sky: '#ffd2a1', grass: '#8fae3f', band: '#e8873a' },
  { name: 'Frostwane', days: [10, 11, 12], sky: '#cfd8ec', grass: '#6f9e57', band: '#7f9fc4' },
];

export const FAIR_DAYS = {
  5: { crop: 'pepper', label: 'Pepper Fair' },
  8: { crop: 'moonmelon', label: 'Melon Fair' },
  11: { crop: 'marigold', label: 'Petal Fair' },
};

/** The season a day belongs to. */
export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / 3))];
}

/** Blooms that must reach the basket today, or a sun is lost at dusk. */
export function quotaFor(day) {
  return Math.min(1 + Math.floor((day - 1) * 0.7), 8);
}
