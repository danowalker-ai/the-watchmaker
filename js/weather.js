// Weather comes and goes on its own: each visit rolls for rain by season, unless the
// player chooses Rainy or Clear in settings. Rain layers over the town and season sounds.
export const RAIN_SOUNDS = ['Gentle_Rain_Roof_1', 'Gentle_Rain_Roof_2', 'Gentle_Rain_Roof_3', 'Gentle_Rain_Roof_4', 'Rain_on_Window'];
const CHANCE = { spring: 0.35, summer: 0.2, autumn: 0.35, winter: 0.15 };

export const rainChance = season => CHANCE[season] ?? 0.25;

const pickRain = rng => RAIN_SOUNDS[Math.min(RAIN_SOUNDS.length - 1, Math.floor(rng() * RAIN_SOUNDS.length))];

/** Name of the weather loop for this visit, or null for clear skies. */
export function weatherLayer(season, choice = 'auto', rng = Math.random) {
  if (choice === 'clear') return null;
  if (choice === 'rain') return pickRain(rng);
  return rng() < rainChance(season) ? pickRain(rng) : null;
}

export const THUNDER_SOUNDS = ['Distant_Thunder_1', 'Distant_Thunder_2', 'Distant_Thunder_3', 'Distant_Thunder_4'];

/** While it rains: when the next soft roll of thunder comes (45-150 s away) and which one. */
export function thunderPlan(rain, rng = Math.random) {
  if (!rain) return null;
  const delayMs = Math.round(45000 + rng() * 105000);
  const sound = THUNDER_SOUNDS[Math.min(THUNDER_SOUNDS.length - 1, Math.floor(rng() * THUNDER_SOUNDS.length))];
  return { delayMs, sound };
}
