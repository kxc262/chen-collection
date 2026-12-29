import { southernCaribbeanNotes } from './content.js';

// With no offers, the Destinations page has no offers section.
// An offer leaves the site by itself after its last booking day.
// `price` has to be the total, with taxes and mandatory fees.
// `ends` is the last day to book, as YYYY-MM-DD.
//
// This example is made up:
// {
//   title: 'Balcony cabin sale',
//   supplier: 'Example Cruise Line',
//   detail: 'A 7-night Southern Caribbean cruise from San Juan on March 6, 2027. New bookings only.',
//   price: '$2,492 for two people',
//   ends: '2027-01-31',
// },
export const offers = [];

export const destination = {
  name: 'Southern Caribbean by ship',
  intro: 'Warm water, short distances between islands, and a different country most days.',
  facts: [
    ['Good for', 'Snorkeling, short hikes, and groups that want different things each day.'],
    ['When to go', 'December through April is the driest stretch. It also costs more.'],
    ['Watch for', 'Hurricane season runs from June through November. These islands are hit less often than the northern Caribbean, although it still happens.'],
    ['Bring', 'A passport, even if your cruise line says you can sail without one. You would need it to fly home early.'],
  ],
  places: [
    { name: 'St. Maarten', text: 'One island, two countries. Planes land right over the sand at Maho Beach.' },
    { name: 'St. Lucia', text: 'The Pitons rise straight out of the water. Gros Piton is a half-day guided hike.' },
    { name: 'Grenada', text: 'You can snorkel over the underwater sculpture park at Moliniere Bay.' },
    { name: 'Barbados', text: 'Carlisle Bay has shipwrecks and sea turtles in shallow water near the port.' },
    { name: 'Antigua', text: "Nelson's Dockyard is a restored naval yard, with hiking trails above the harbor." },
  ],
  note: southernCaribbeanNotes,
};
