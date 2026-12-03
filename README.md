# Royal Mansour Casablanca — Réservation

Projet de réservation d'hôtel avec une vitrine 3D immersive.

| Partie | Stack | État |
|---|---|---|
| `frontend/` | React 18, Vite, Three.js, React Three Fiber, Drei (CameraControls), Postprocessing (N8AO, Bloom), Framer Motion, React Router | ✅ en place |
| `backend/` | ASP.NET Core Web API, Entity Framework Core, SQL Server | ⏳ prochaine étape |

## Lancer le frontend

```bash
cd royal-mansour/frontend
npm install
npm run dev
```

Puis ouvrir http://localhost:5173.

Sans backend, le front utilise des données simulées (`src/data/rooms.js`) et enregistre les réservations dans le `localStorage`.

## Ce que contient le front

Visualisation architecturale interactive : **extérieur → étage → chambre → réservation**, dans une scène 3D continue.

- **Extérieur** (`/`, `src/three/exterior/`) : tour modélisée d'après la photo de référence (pierre claire, fenêtres en creux, bandeaux, plan à pans coupés, 3 niveaux vitrés, auvent débordant éclairé, socle vitré et marquise), quartier réel autour de l'avenue des FAR (bâtiments et rues **OpenStreetMap**, palmiers, lampadaires, traînées de phares), ciel de crépuscule, HDRI, AO, bloom. Caméra initiale = cadrage de la photo ; rotation / zoom ; survol d'un étage = surbrillance ; clic = l'étage s'ouvre.
- **Étage** (`/etage/:n`) : même scène, la caméra glisse, les étages supérieurs s'effacent et le plan apparaît dans la tour (unités à pans coupés, cloisons, couloir, noyau). Survol / clic sur une chambre, panneau latéral, bouton « Vue extérieure ».
- **Chambre** (`/chambre/:numero`, `src/three/interior/`) : un intérieur distinct par famille de catégorie (Deluxe, Premier/Corner, Junior Deluxe, Junior Premier/Executive, Signature/Privilège/Vintage, Exception), reconstitué d'après les **photos officielles** (boiseries, marbres violet/blanc, laiton, velours, moquettes Art déco, canapé courbe, paravent ajouré…). Vue à hauteur d'œil (on regarde autour de soi, points de vue prédéfinis) et vue d'ensemble. Retour à l'étage ou à l'extérieur.
- **Réservation** en 4 étapes, avec le n° de chambre conservé.

**Données** : `src/data/hotel.js` — effectifs, surfaces et étages **officiels** (45 Deluxe, 39 Premier, 9 Corner, 12 Junior Deluxe, 18 Junior Premier, 9 Executive, 6 Signature, 6 Privilège, Vintage, 2 duplex, Princière, Royale = 149). Plans d'étage et numéros : **reconstruction approximative** (signalée dans l'interface). Tests : `npm test`.

**Assets** : `node scripts/fetch-assets.mjs` (textures, meubles, HDRI **CC0 Poly Haven**) et `node scripts/build-city.mjs` (quartier OSM → `src/data/city.json`, © OpenStreetMap contributors, ODbL). Aucune photo officielle n'est intégrée au site : elles ont servi uniquement de référence.

## Contrat d'API prévu pour le backend .NET

`src/services/api.js` bascule sur l'API dès que `VITE_API_URL=/api` est défini (le proxy Vite redirige `/api` vers `http://localhost:5080`).

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/rooms` | Liste des suites (`id, slug, name, tagline, size, maxGuests, bed, view, pricePerNight, palette, amenities`) |
| GET | `/api/rooms/{id}/availability?checkIn=&checkOut=` | `{ available: bool }` |
| GET | `/api/floors/{n}` | Unités d'un étage (`number, floor, floors, categoryId, available, position`) |
| POST | `/api/reservations` | Corps : `roomId, unitNumber, checkIn, checkOut, adults, children, firstName, lastName, email, phone, specialRequests, totalPrice` → renvoie la réservation avec `confirmationCode` |

Tables SQL Server envisagées : `RoomCategories`, `Units` (n°, étage(s), catégorie), `Guests`, `Reservations` (avec contrainte de non-chevauchement des dates par unité).
