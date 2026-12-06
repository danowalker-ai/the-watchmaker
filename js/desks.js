// The four apprenticeships. Hotspots are % of each cut-out image.
export const DESKS = [
  {
    id: 'paris', chime: 'Mantel_Clock_Chime_1', roomTone: 'Workshop_Room_Tone_1', ambience: 'Paris_Street_Morning', ambienceEvening: 'Paris_Evening', short: 'Paris', name: 'The Paris Atelier', place: 'Paris, near the Rue de Rivoli',
    blurb: 'Lilies, irises and a glass roof over the rooftops of Paris.',
    img: 'assets/img/desk-paris.webp', w: 1151, h: 1293,
    spots: { desk: { x: 45, y: 59, w: 30, h: 8 }, journal: { x: 68, y: 37, w: 9, h: 9 }, clock: { x: 77, y: 23, w: 7, h: 6 }, research: { x: 62, y: 27, w: 10, h: 6 } },
    master: { name: 'Madame Céleste Arnaud', letter: `Welcome to the atelier. The bench by the window is yours now. Paris will bring you its watches the way it brings everything: with a story and a little drama. Listen to both. Mend what you are given, and give it back better than it came.\n\n— Céleste Arnaud, Maîtresse Horlogère` },
  },
  {
    id: 'swiss', chime: 'Mantel_Clock_Chime_2', roomTone: 'Workshop_Room_Tone_2', ambience: 'Jura_Village_Morning', ambienceEvening: 'Jura_Evening', short: 'The Swiss Jura', name: 'The Jura Workshop', place: 'A watchmaking village in the Swiss Jura',
    blurb: 'Ginkgo glass, blue enamel and church spires across the valley.',
    img: 'assets/img/desk-swiss.webp', w: 1210, h: 1238,
    spots: { desk: { x: 50, y: 55, w: 34, h: 8 }, journal: { x: 68, y: 36, w: 9, h: 10 }, clock: { x: 79, y: 38, w: 8, h: 8 }, research: { x: 10, y: 35, w: 10, h: 14 } },
    master: { name: 'Monsieur Jules Perret', letter: `In this valley we say a watch is a winter's patience made small. You will start with simple things: straps, glass, batteries. Do them slowly and well. Precision is only care, repeated.\n\n— Jules Perret, maître horloger` },
  },
  {
    id: 'english', chime: 'Mantel_Clock_Chime_3', roomTone: 'Workshop_Room_Tone_3', ambience: 'College_Town_Afternoon', ambienceEvening: 'College_Town_Evening', short: 'An English college town', name: 'The College Town Workshop', place: 'An old English college town',
    blurb: 'Oak beams, Morris wallpaper and leaded glass toward the spires.',
    img: 'assets/img/desk-english.webp', w: 1126, h: 1295,
    spots: { desk: { x: 40, y: 62, w: 34, h: 8 }, journal: { x: 80, y: 47, w: 9, h: 9 }, clock: { x: 82, y: 35, w: 7, h: 7 }, research: { x: 62, y: 30, w: 14, h: 8 } },
    master: { name: 'Mr Edmund Hale', letter: `Dear apprentice, the tea is in the left drawer and the tools are in the right. Our customers are dons, students and grandmothers, and every one of them is in a hurry until they sit down. Make them a cup and listen.\n\n— E. Hale, Watch & Clock Repairs` },
  },
  {
    id: 'american', chime: 'Mantel_Clock_Chime_4', roomTone: 'Workshop_Room_Tone_4', ambience: 'Main_Street_Morning', ambienceEvening: 'Main_Street_Night', short: 'The American Midwest', name: 'The Main Street Shop', place: 'A railroad town in the American Midwest',
    blurb: 'Craftsman oak, a water tower and brick storefronts out the window.',
    img: 'assets/img/desk-american.webp', w: 1197, h: 1294,
    spots: { desk: { x: 45, y: 55, w: 30, h: 8 }, journal: { x: 82, y: 38, w: 10, h: 10 }, clock: { x: 80, y: 27, w: 8, h: 7 }, research: { x: 12, y: 38, w: 12, h: 14 } },
    master: { name: 'Mr Amos Whitcomb', letter: `Welcome aboard. This town set its clocks by the railroad for a hundred years, and folks still care what time it is. You'll see nurses' watches, farmers' watches and a few heirlooms. Treat every one like it's the only one they own. Most times, it is.\n\n— Amos Whitcomb, Whitcomb & Son` },
  },
];

export const deskById = id => DESKS.find(d => d.id === id) || DESKS[0];

/** Outdoor sound for this desk at this hour: evening track from 6 pm to 6 am when there is one. */
export function ambienceFor(desk, hour = new Date().getHours()) {
  const evening = hour >= 18 || hour < 6;
  return (evening && desk.ambienceEvening) || desk.ambience;
}
