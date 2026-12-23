/**
 * Everything specific to one development lives here.
 * To reuse the site for another building: change this file, replace /public/media, done.
 */
export type RoomId = 'living' | 'dining' | 'kitchen' | 'bedroom' | 'balcony';
export type Status = 'available' | 'reserved' | 'sold';
export interface HomeType {
  id: string; label: string; beds: number; unit: number; balcony: number; faces: string;
  /** Outline on the floor plate, in metres from the tower centre (x east, y north). */
  outline: [number, number][];
}

export const project = {
  name: 'Emaar Karachi',
  place: 'Emaar Oceanfront, DHA Phase 8',
  tagline: 'Homes on the last curve of Karachi’s shore',
  /** Shown permanently. Remove only when the developer has approved the content. */
  disclaimer: 'Unofficial concept. Not affiliated with or endorsed by Emaar. Images are artist’s impressions; availability is sample data.',
  contact: {
    /** International format, digits only. Leave empty to hide the WhatsApp step. */
    whatsapp: '',
    /** POST endpoint that receives visit requests as JSON. Empty = saved in this browser only. */
    leadEndpoint: '',
    visitAddress: 'Emaar Oceanfront, DHA Phase 8, Karachi',
  },
  /** From the community page on pk.emaar.com, checked 23 December 2026. */
  nearby: [{ n: 5, what: 'to parks' }, { n: 5, what: 'to top schools' }, { n: 10, what: 'to Dolmen Mall' }],
  /** Film frames, produced by blender/scripts/film.py */
  film: { width: 1440, height: 810, buildStart: 0.34, buildEnd: 0.97 },
  fly: { bands: [{ id: 'low', from: 1, to: 7 }, { id: 'mid', from: 8, to: 14 }, { id: 'high', from: 15, to: 20 }] },
  floors: { typical: 20, penthouse: 3 },
  evening: { times: ['4:45 pm', '5:46 pm', '6:10 pm', '7:15 pm'], minutes: [1005, 1066, 1090, 1155], sunset: '5:46 pm' },
};

/** Six homes per typical floor. Areas (sq ft) are from the published Pearl & Reef Towers brochure. */
export const homes: HomeType[] = [
  { id: 'A', label: 'Type F+', beds: 3, unit: 2319, balcony: 129, faces: 'South-east, open sea', outline: [[6.8, -13.87], [21.8, -13.4], [22.79, -1.0], [13.4, -1.0], [10.4, -4.6], [6.8, -5.2]] },
  { id: 'B', label: 'Type C+', beds: 2, unit: 1526, balcony: 108, faces: 'South, open sea', outline: [[-6.8, -14.2], [6.8, -13.87], [6.8, -5.2], [-6.8, -5.2]] },
  { id: 'C', label: 'Type E+', beds: 3, unit: 2060, balcony: 131, faces: 'South-west, sea and sunset', outline: [[-24, -12.4], [-6.8, -14.2], [-6.8, -5.2], [-10.9, -4.2], [-12.6, -1.0], [-23.17, -1.0]] },
  { id: 'D', label: 'Type F+', beds: 3, unit: 2319, balcony: 129, faces: 'North-west, bay and city', outline: [[-23.17, -1.0], [-12.6, -1.0], [-9.6, 4.4], [-2.8, 5.0], [-2.8, 13.97], [-22.1, 13.7]] },
  { id: 'E', label: 'Type A+', beds: 1, unit: 1106, balcony: 108, faces: 'North, gardens', outline: [[-2.8, 5.0], [6.8, 5.0], [6.8, 14.1], [-2.8, 13.97]] },
  { id: 'F', label: 'Type E+', beds: 3, unit: 2060, balcony: 131, faces: 'North-east, bay', outline: [[6.8, 5.0], [10.8, 5.0], [11.2, 1.2], [13.4, -1.0], [22.79, -1.0], [23.9, 12.8], [6.8, 14.1]] },
];
export const plateOutline: [number, number][] = [[-24, -12.4], [-6.8, -14.2], [21.8, -13.4], [23.9, 12.8], [6.8, 14.1], [-22.1, 13.7]];

/** Published amenities, from the brochure. */
export const amenities = [
  { title: 'Outdoor pool', text: 'A resort-style deck beside the tower, with a separate children’s pool.' },
  { title: 'Gymnasium', text: 'A fitness centre for residents inside the podium.' },
  { title: 'Gardens and play area', text: 'Landscaped grounds, jogging tracks and a place for children to play.' },
  { title: 'Barbecue terrace', text: 'A shared space for evenings with family and neighbours.' },
  { title: 'Multipurpose hall', text: 'Room for a celebration that is bigger than your drawing room.' },
  { title: 'Security and parking', text: 'Dedicated parking, CCTV in shared areas and an intercom to every home.' },
];

/** Copy for the scroll sequences. `from` and `to` are positions within the sequence, 0 to 1. */
export const story = {
  model: [
    { from: 0, to: 0.3, title: 'Lift the roof off', text: 'The show home, from bedroom to corner window.' },
    { from: 0.36, to: 0.64, title: 'One long room by the sea', text: 'Living and dining share 41 feet of glass, with the kitchen open behind them.' },
    { from: 0.7, to: 1.01, title: 'Everything faces the water', text: 'The balcony runs along the living room, so the horizon is never far from the sofa.' },
  ],
  evening: [
    { from: 0, to: 0.26, title: 'Come home before sunset', text: 'Late light reaches the back wall.' },
    { from: 0.34, to: 0.62, title: 'Watch the day go', text: 'The sun drops into the Arabian Sea, right outside the living room.' },
    { from: 0.7, to: 1.01, title: 'Stay for the night', text: 'Lamps on, doors open, waves below.' },
  ],
};
