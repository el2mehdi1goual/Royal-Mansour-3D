// Catalogue des catégories (forme des DTO de l'API .NET : GET /api/rooms).
// Source unique : src/data/hotel.js
export { categories as rooms } from './hotel'

export const experiences = [
  { title: 'Le Spa', text: 'Hammam traditionnel, rituels à l’argan et piscine intérieure sous verrière.', icon: '✦' },
  { title: 'Gastronomie', text: 'Cuisine marocaine revisitée et table française étoilée au dernier étage.', icon: '◆' },
  { title: 'Les Hauteurs', text: 'Restaurants et bar panoramique face à l’Atlantique et à la mosquée Hassan II.', icon: '❖' },
  { title: 'Majordomes', text: 'Un service discret, disponible jour et nuit, pour chaque suite.', icon: '✧' },
]
