import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getUnit, getCategory, APPROX_NOTE } from '../data/hotel'
import { formatMAD } from '../services/api'
import { ordinal } from '../components/floorText'
import NotFound from '../components/NotFound'
import { kitInfo } from '../three/interior/views'

const RoomInterior = lazy(() => import('../three/RoomInterior'))

export default function RoomView() {
  const { numero } = useParams()
  const unit = getUnit(numero)
  const cat = unit && getCategory(unit.categoryId)
  const info = useMemo(() => (cat ? kitInfo(cat) : null), [cat])
  // entrée en douceur : vue d'ensemble, puis on descend à hauteur d'œil
  const [mode, setMode] = useState('overview')
  const [view, setView] = useState(0)
  useEffect(() => {
    setMode('overview'); setView(0)
    const t = setTimeout(() => setMode('eye'), 2600)
    return () => clearTimeout(t)
  }, [numero])

  if (!unit) return <NotFound title="Chambre introuvable" text="Ce numéro ne correspond à aucun hébergement. Choisissez un étage sur la tour." />

  return (
    <motion.main className="room-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <div className="room-page__stage">
        <Suspense fallback={null}>
          <RoomInterior category={cat} mode={mode} view={view} />
        </Suspense>
        <div className="room-nav">
          <div className="room-nav__modes">
            <button className={mode === 'eye' ? 'on' : ''} onClick={() => setMode('eye')}>Hauteur d’œil</button>
            <button className={mode === 'overview' ? 'on' : ''} onClick={() => setMode('overview')}>Vue d’ensemble</button>
          </div>
          <div className="room-nav__views">
            {info.views.map((v, i) => (
              <button key={v.label} className={mode === 'eye' && view === i ? 'on' : ''} onClick={() => { setView(i); setMode('eye') }}>{v.label}</button>
            ))}
          </div>
        </div>
        <p className="viewer__hint">{mode === 'eye' ? 'Glissez pour regarder autour de vous · molette pour zoomer' : 'Glissez pour tourner · molette pour approcher'}</p>
      </div>

      <aside className="room-card">
        <div className="room-card__back">
          <Link to={`/etage/${unit.floor}`} className="link-gold">← {ordinal(unit.floor)}</Link>
          <Link to="/" className="link-gold">Vue extérieure</Link>
        </div>
        <p className="kicker">N° {unit.number}{unit.floors.length > 1 ? ` · étages ${unit.floors.join(' – ')}` : ''}</p>
        <h1 className="title room-card__title">{cat.name}{unit.theme ? ` · ${unit.theme}` : ''}</h1>
        <p className="muted">{cat.tagline}</p>
        <ul className="unit-card__facts">
          <li><span>Surface</span>{cat.size} m²</li>
          <li><span>Vue</span>{cat.view}</li>
          <li><span>Lit</span>{cat.bed}</li>
          <li><span>Voyageurs</span>jusqu’à {cat.maxGuests}</li>
        </ul>
        <ul className="tags">{cat.amenities.map((a) => <li key={a}>{a}</li>)}</ul>
        <p className="unit-card__price"><small>par nuit, à partir de</small>{formatMAD(cat.pricePerNight)}</p>
        <p className={`status ${unit.available ? 'ok' : 'ko'}`}>{unit.available ? 'Disponible' : 'Indisponible aux dates courantes'}</p>
        {unit.available
          ? <Link to={`/reservation?room=${cat.slug}&unit=${unit.number}`} className="btn btn--gold">Réserver cette chambre</Link>
          : <button className="btn" disabled>Réserver cette chambre</button>}
        <p className="approx">
          Intérieur reconstitué d’après les photos officielles de la catégorie (matériaux, couleurs, mobilier).
          {cat.group === 'exceptional' || cat.bedrooms ? ' Seuls les espaces principaux sont représentés.' : ''} {APPROX_NOTE}
        </p>
      </aside>
    </motion.main>
  )
}
