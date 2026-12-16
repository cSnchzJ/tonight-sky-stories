// Campaigns: each culture is a campaign, each object of the sky it told a story about is a
// mission. A mission is won by going outside and tapping "¡Lo encontré!" on any of its stories
// (either reading level). Progress lives only on the visitor's phone (see visitor.ts).
//
// Each campaign has the colour of its material, the same one its reveal uses: amate paper for
// the Mexica, a black-figure vase for Greece and Rome, silk for China, clay for Babylon, and for
// the cultures whose stories were told aloud (Māori, Seri), the night itself.

export interface Campaign {
  id: string;
  name: string;
  cultures: string[]; // story `culture` values that belong to it
  material: string;
  color: string;
}

export const CAMPAIGNS: Campaign[] = [
  { id: 'mexica', name: 'Mexica', cultures: ['Mexica'], material: 'Códice de amate', color: '#c49660' },
  { id: 'grecia-roma', name: 'Grecia y Roma', cultures: ['Griega', 'Grecolatina'], material: 'Vasija de figuras negras', color: '#cf7a42' },
  { id: 'china', name: 'China', cultures: ['China'], material: 'Rollo de seda', color: '#d0473b' },
  { id: 'babilonica', name: 'Babilónica', cultures: ['Babilónica'], material: 'Tablilla de arcilla', color: '#b2946c' },
  { id: 'maori', name: 'Māori', cultures: ['Maorí'], material: 'Tradición oral', color: '#4fa3a0' },
  { id: 'seri', name: 'Seri (comcáac)', cultures: ['Seri (comcáac)'], material: 'Tradición oral', color: '#d6a24e' },
];

export const campaignOf = (culture: string) => CAMPAIGNS.find((c) => c.cultures.includes(culture));
