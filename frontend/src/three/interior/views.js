// Dimensions et points de vue à hauteur d'œil de chaque intérieur (module léger, sans three.js).
// Les coordonnées suivent les compositions de kits.jsx (baies au nord, entrée au sud, bain à l'ouest).
export function kitInfo(category) {
  const s = category.slug
  if (s === 'deluxe') return { W: 9, D: 6.2, H: 2.9, views: [
    { label: 'Entrée', pos: [3.6, 1.6, 2.6], target: [-1.4, 1.1, -0.6] },
    { label: 'Le lit', pos: [3.3, 1.45, 0.1], target: [-1.9, 1.2, 0] },
    { label: 'La baie', pos: [0.2, 1.6, 2.2], target: [1.8, 1.3, -3.1] },
    { label: 'Salle de bain', pos: [-1.4, 1.6, 2.0], target: [-3.8, 1.2, -1.2] },
  ] }
  if (s === 'premier') { const W = 10.6, bx = -W / 2 + 2.8; return { W, D: 6.6, H: 2.9, views: [
    { label: 'Entrée', pos: [W / 2 - 1.2, 1.6, 2.8], target: [bx, 1.2, -0.6] },
    { label: 'Le lit', pos: [bx + 5.2, 1.45, -0.3], target: [bx, 1.3, -0.3] },
    { label: 'Mur en quartzite', pos: [0, 1.6, 1.6], target: [W / 2, 1.4, -0.2] },
    { label: 'Salle de bain', pos: [bx + 0.4, 1.6, 2.2], target: [-W / 2 + 0.6, 1.2, -1] },
  ] } }
  if (s === 'corner') { const W = 9.6, bx = -W / 2 + 2.6; return { W, D: 6.6, H: 2.9, views: [
    { label: 'Vue Hassan II', pos: [bx + 2.6, 1.6, 2.4], target: [W / 2, 1.5, -2.2] },
    { label: 'Le salon', pos: [0.2, 1.5, 2.6], target: [3.0, 0.8, -1.2] },
    { label: 'Le lit', pos: [bx + 4.6, 1.5, 1.6], target: [bx, 1.1, 0.6] },
    { label: 'Salle de bain', pos: [bx + 0.4, 1.6, 2.2], target: [-W / 2 + 0.6, 1.2, -1] },
  ] } }
  if (s === 'junior-deluxe' || s === 'junior-premier') {
    const premier = s === 'junior-premier'
    const W = premier ? 12.2 : 11.6, D = premier ? 7.4 : 7, bx = -W / 2 + 2.9, lx = bx + 6.2
    return { W, D, H: 3, views: [
      { label: 'Chambre', pos: [bx + 5.4, 1.6, D / 2 - 0.9], target: [bx, 1.2, -0.3] },
      { label: 'Salon', pos: [bx + 3.6, 1.6, 1.2], target: [lx + 1.2, 0.8, -D / 2 + 1.4] },
      { label: 'La baie', pos: [lx - 1, 1.6, 2.4], target: [lx + 0.5, 1.4, -D / 2] },
      { label: 'Salle de bain', pos: [bx + 0.4, 1.6, 2.6], target: [-W / 2 + 0.6, 1.2, -1.2] },
    ] }
  }
  if (s === 'executive') { const W = 15, D = 8.6, bx = -W / 2 + 2.9, pb = bx + 4.8; return { W, D, H: 3, views: [
    { label: 'Salle à manger', pos: [W / 2 - 1.2, 1.6, D / 2 - 0.8], target: [pb + 2.2, 0.9, 1.2] },
    { label: 'Salon', pos: [pb + 1.0, 1.6, -0.4], target: [W / 2 - 2.0, 0.8, -1.8] },
    { label: 'Chambre', pos: [pb - 0.6, 1.6, 0.4], target: [bx, 1.2, 0] },
    { label: 'Salle de bain', pos: [bx + 0.4, 1.6, 3.2], target: [-W / 2 + 0.6, 1.2, -1.2] },
  ] } }
  if (s === 'signature' || s === 'privilege' || s === 'vintage') {
    const W = s === 'privilege' ? 17 : 16, D = s === 'privilege' ? 9.6 : 9.4, bx = -W / 2 + 3
    const lx = bx + (s === 'privilege' ? 9.4 : s === 'vintage' ? 8.6 : 9.0)
    return { W, D, H: 3.1, views: [
      { label: 'Le salon', pos: [lx + 0.8, 1.55, -D / 2 + 1.1], target: [lx - 0.2, 0.75, 1.6] },
      { label: s === 'vintage' ? 'Enfilade & miroir' : 'Paravent & chambre', pos: [lx + 1.5, 1.6, 0.4], target: s === 'vintage' ? [lx - 0.6, 1.2, -D / 2] : [bx + 1, 1.2, -0.8] },
      { label: 'La baie', pos: [lx + 2, 1.6, 1.4], target: [lx - 1, 1.6, -D / 2] },
      { label: 'Salle de bain', pos: [bx + 0.5, 1.6, 3.2], target: [-W / 2 + 0.6, 1.2, -1.4] },
    ] }
  }
  return { W: 20, D: 11, H: 5.6, views: [
    { label: 'Grand salon', pos: [4.6, 1.65, 4.4], target: [-1.5, 1.4, -1.0] },
    { label: 'Vue Hassan II', pos: [0.5, 1.65, 2.6], target: [-2.5, 2.4, -6] },
    { label: 'Escalier & lustre', pos: [3, 1.65, 3], target: [-7.6, 3.2, -3.1] },
    { label: category.slug === 'prestige-duplex' ? 'Piano' : 'Salle à manger', pos: [1.5, 1.65, 3.8], target: [6.6, 1, 1.6] },
  ] }
}
