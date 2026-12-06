// The year turns as the player returns. Seasons follow the calendar (Northern Hemisphere)
// unless the player picks one in settings. Each season can add a soft layer over the town sound.
const BY_MONTH = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// day: 6 am to 6 pm; night: the rest. Seasons without a sound yet stay silent.
const SOUNDS = {
  spring: { day: 'Spring_Birdsong' },
  summer: { day: 'Summer_Afternoon' },
  autumn: { day: 'Autumn_Wind_Leaves' },
  winter: { day: 'Winter_Hush', night: 'Winter_Hush' },
};
export const SOUND_FILES = [...new Set(Object.values(SOUNDS).flatMap(s => Object.values(s)))];

export function seasonOf(month = new Date().getMonth(), choice = 'calendar') {
  return SEASONS.includes(choice) ? choice : BY_MONTH[month];
}

export function seasonLayer(season, hour = new Date().getHours()) {
  const part = hour >= 6 && hour < 18 ? 'day' : 'night';
  return SOUNDS[season]?.[part] || null;
}
