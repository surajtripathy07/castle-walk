import { NAMES, GROUPS } from './places.js';

// What the paintings' captions say while it is Christmas: [name in THINGS] in place of the everyday line.
export const AT_CHRISTMAS = {
  'Sir Cadogan': 'He is giving a party. Two monks and some old headmasters came, and the pony has not been asked to dance.',
  'The monks in their cellar': 'The barrel nearest the front is empty. Ask the Fat Lady, and her friend Violet.',
};
// The line that comes up by itself on arriving somewhere is the place's own note, not the picture's: [cell in NAMES].
export const NOTES_AT_CHRISTMAS = {
  east_landing7: 'He is giving a party in his frame. The guests have found the punch, and he will fight anyone who says it is late.',
  fat_lady_corridor: 'She and a friend have emptied a barrel. She opens for a password, if she can remember what it was.',
  owlery: 'Parcels in, parcels out. The birds with the heaviest ones are not speaking to anybody.',
};
// Changed in place, since the build reads the same list outside a browser, where there is no season.
export const dressWords = (things) => { for (const k in NOTES_AT_CHRISTMAS) if (NAMES[k]) NAMES[k][1] = NOTES_AT_CHRISTMAS[k]; things.forEach(q => { if (AT_CHRISTMAS[q[5]]) q[6] = AT_CHRISTMAS[q[5]]; });
  // Take me leaves the visitor facing the owls that have the parcels, a little left of the everyday view.
  for (const [n, q] of GROUPS[0][1]) if (n === 'Owlery') q.view = (W) => { const t = W.places.get('owl').T, P = (a, r, h) => [t.c[0] + Math.cos(t.end + a) * r, t.top + h, t.c[1] + Math.sin(t.end + a) * r]; return [P(3.3, 2.4, 0), P(2.55, 5, 3.0)]; }; };
