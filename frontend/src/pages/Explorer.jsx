import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { floors, getFloor, getCategory, GROUP_COLORS, GROUP_LABELS, APPROX_NOTE } from '../data/hotel'
import { formatMAD } from '../services/api'
import { ordinal, floorSummary } from '../components/floorText'
import HomeSections from '../components/HomeSections'
import NotFound from '../components/NotFound'
import Intro from '../components/Intro'
import { shouldPlayOpening } from '../three/exterior/opening'

const OPENING_KEY = 'rm-opening-seen'

// Décidé une fois par chargement de page (StrictMode appelle les initialiseurs deux fois) :
// première visite de l'accueil dans la session, sans « réduire les animations ». Consommé au démontage,
// pour ne jamais rejouer en revenant d'une autre page.
let openingDecision
let openingConsumed = false
function getOpening(path) {
  if (openingConsumed) return null
  if (openingDecision === undefined) openingDecision = decideOpening(path)
  return openingDecision
}
function decideOpening(path) {
  let seen = true
  try { seen = sessionStorage.getItem(OPENING_KEY) === '1' } catch { /* stockage indisponible : pas d'ouverture */ }
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const play = shouldPlayOpening({ path, seen, reducedMotion })
  if (play) try { sessionStorage.setItem(OPENING_KEY, '1') } catch { /* ignore */ }
  return play ? { at: performance.now() } : null
}

const ExteriorScene = lazy(() => import('../three/exterior/ExteriorScene'))

function Loading() {
  return (
    <div className="room-loader">
      <span>Construction de la tour…</span>
      <i><b className="indeterminate" /></i>
    </div>
  )
}

function UnitCard({ unit, onClose }) {
  const cat = getCategory(unit.categoryId)
  return (
    <motion.div className="unit-card" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <button className="link-gold unit-card__back" onClick={onClose}>← Toutes les chambres</button>
      <p className="kicker">N° {unit.number}{unit.level === 'upper' ? ' · niveau supérieur' : ''}</p>
      <h2>{cat.name}{unit.theme ? ` · ${unit.theme}` : ''}</h2>
      <p className="muted">{cat.tagline}</p>
      <ul className="unit-card__facts">
        <li><span>Surface</span>{cat.size} m²</li>
        <li><span>Vue</span>{cat.view}</li>
        <li><span>Lit</span>{cat.bed}</li>
        <li><span>Voyageurs</span>jusqu’à {cat.maxGuests}</li>
        {unit.floors.length > 1 && <li><span>Niveaux</span>{unit.floors.join(', ')}</li>}
      </ul>
      <p className="unit-card__price"><small>par nuit</small>{formatMAD(cat.pricePerNight)}</p>
      <p className={`status ${unit.available ? 'ok' : 'ko'}`}>{unit.available ? 'Disponible' : 'Indisponible aux dates courantes'}</p>
      <div className="unit-card__actions">
        <Link to={`/chambre/${unit.number}`} className="btn btn--gold">Entrer en 3D</Link>
        {unit.available
          ? <Link to={`/reservation?room=${cat.slug}&unit=${unit.number}`} className="btn">Réserver</Link>
          : <button className="btn" disabled>Réserver</button>}
      </div>
    </motion.div>
  )
}

export default function Explorer() {
  const { n } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [opening] = useState(() => getOpening(location.pathname))
  useEffect(() => () => { openingConsumed = true }, [])
  const [openingDone, setOpeningDone] = useState(!opening)
  const endOpening = useCallback(() => setOpeningDone(true), [])
  const floor = n != null ? getFloor(n) : null
  const selected = floor && floor.kind === 'rooms' ? floor.number : null
  const [hovered, setHovered] = useState(null)
  const [unitNo, setUnitNo] = useState(null)
  useEffect(() => { setUnitNo(null); setHovered(null) }, [n])

  if (n != null && !floor) return <NotFound title="Cet étage n’existe pas" text="La tour compte 24 niveaux, du rez-de-chaussée au 23ᵉ étage." />
  if (floor && floor.kind === 'public')
    return <NotFound title={`${ordinal(floor.number)} — ${floor.label}`} text="Les étages 0 à 5 accueillent les espaces communs. Les chambres commencent au 6ᵉ étage." />

  const pick = (k, pointerType) => {
    const f = getFloor(k)
    if (!f || f.kind === 'public') return setHovered(k)
    if (pointerType === 'touch' && hovered !== k) return setHovered(k)
    navigate(`/etage/${k}`)
  }
  const info = hovered != null ? getFloor(hovered) : null
  const unit = selected != null && unitNo ? floor.units.find((u) => u.number === unitNo) : null
  const step = (d) => { const k = selected + d; if (getFloor(k)?.kind === 'rooms') navigate(`/etage/${k}`) }

  return (
    <motion.main className={`explorer ${selected != null ? 'explorer--floor' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <section className="explorer__stage">
        <Suspense fallback={<Loading />}>
          <ExteriorScene
            hovered={hovered}
            selected={selected}
            selectedUnit={unitNo}
            onHover={setHovered}
            onSelect={pick}
            onSelectUnit={setUnitNo}
            opening={opening}
            onOpeningDone={endOpening}
          />
        </Suspense>

        <AnimatePresence>
          {selected == null && openingDone && (
            <motion.div className="tower-hero__copy" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <p className="kicker">Avenue des FAR · Casablanca</p>
              <h1 className="display">Royal Mansour</h1>
              <p className="display-sub">Explorez la tour</p>
              <p className="lead">Tournez autour de l’hôtel, survolez un étage, cliquez pour l’ouvrir, puis entrez dans une chambre.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {info && hovered !== selected && (
            <motion.div key={info.number} className="floor-tip" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <span className="floor-tip__n">{ordinal(info.number)}</span>
              <strong>{info.label}</strong>
              <small>{floorSummary(info)}</small>
              {info.kind === 'rooms' && <button className="btn btn--gold btn--sm" onClick={() => navigate(`/etage/${info.number}`)}>Explorer l’étage</button>}
            </motion.div>
          )}
        </AnimatePresence>

        {selected == null && (
          <nav className="floor-list" aria-label="Étages">
            {[...floors].reverse().map((f) => {
              const groupsOn = [...new Set(f.units.map((u) => getCategory(u.categoryId).group))]
              return (
                <button
                  key={f.number}
                  className={`floor-list__item ${f.kind === 'public' ? 'is-public' : ''} ${hovered === f.number ? 'on' : ''}`}
                  onMouseEnter={() => setHovered(f.number)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(f.number)}
                  onBlur={() => setHovered(null)}
                  onClick={() => f.kind === 'rooms' && navigate(`/etage/${f.number}`)}
                  aria-disabled={f.kind === 'public'}
                  title={`${ordinal(f.number)} — ${f.label}`}
                >
                  <span className="floor-list__n">{f.number}</span>
                  <span className="floor-list__dots">{groupsOn.map((g) => <i key={g} style={{ background: GROUP_COLORS[g] }} />)}</span>
                </button>
              )
            })}
          </nav>
        )}

        {selected != null && (
          <aside className="floor-side floor-side--overlay">
            <button className="link-gold" onClick={() => navigate('/')}>← Vue extérieure</button>
            <div className="floor-side__head">
              <div className="floor-stepper">
                <button onClick={() => step(1)} disabled={selected >= 23} aria-label="Étage supérieur">▲</button>
                <select value={selected} onChange={(e) => navigate(`/etage/${e.target.value}`)} aria-label="Choisir un étage">
                  {floors.filter((f) => f.kind === 'rooms').reverse().map((f) => <option key={f.number} value={f.number}>{f.number}</option>)}
                </select>
                <button onClick={() => step(-1)} disabled={selected <= 6} aria-label="Étage inférieur">▼</button>
              </div>
              <div>
                <p className="kicker">{ordinal(selected)}</p>
                <h1 className="title floor-side__title">{floor.label}</h1>
                <p className="muted small">{floorSummary(floor)}</p>
              </div>
            </div>
            <AnimatePresence mode="wait">
              {unit ? <UnitCard key={unit.number} unit={unit} onClose={() => setUnitNo(null)} /> : (
                <motion.ul key="list" className="unit-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {floor.units.map((u) => {
                    const c = getCategory(u.categoryId)
                    return (
                      <li key={u.number + u.level}>
                        <button className={u.available ? '' : 'off'} onClick={() => setUnitNo(u.number)}>
                          <i style={{ background: u.available ? GROUP_COLORS[c.group] : '#4a4a50' }} />
                          <b>{u.number}</b>
                          <span>{c.name}{u.theme ? ` · ${u.theme}` : ''}{u.level === 'upper' ? ' (niv. sup.)' : ''}</span>
                          <small>{c.size} m²</small>
                        </button>
                      </li>
                    )
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
            <p className="approx">{APPROX_NOTE}</p>
          </aside>
        )}

        {selected != null && <ul className="legend">
          {Object.entries(GROUP_LABELS).map(([g, l]) => <li key={g}><i style={{ background: GROUP_COLORS[g] }} />{l}</li>)}
        </ul>}
        <p className="attribution">Quartier : © OpenStreetMap contributors (ODbL) · Tour modélisée d’après photo · Textures et modèles CC0 Poly Haven</p>
      </section>

      {selected == null && <HomeSections />}
      {opening && !openingDone && <Intro />}
    </motion.main>
  )
}
