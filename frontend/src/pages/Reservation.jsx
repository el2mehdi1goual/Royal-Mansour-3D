import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { getRooms, createReservation, checkAvailability, nightsBetween, formatMAD } from '../services/api'

import { getUnit } from '../data/hotel'
import { ordinal } from '../components/floorText'

const RoomInterior = lazy(() => import('../three/RoomInterior'))

const steps = ['Dates', 'Suite', 'Coordonnées', 'Confirmation']
const iso = (d) => d.toISOString().slice(0, 10)
const addDays = (d, n) => new Date(d.getTime() + n * 86400000)
const TAX_RATE = 0.1

export default function Reservation() {
  const [params] = useSearchParams()
  const today = useMemo(() => new Date(), [])
  const [rooms, setRooms] = useState([])
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [form, setForm] = useState({
    checkIn: iso(addDays(today, 7)),
    checkOut: iso(addDays(today, 10)),
    adults: 2,
    children: 0,
    roomId: null,
    unitNumber: null,
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    specialRequests: '',
  })

  useEffect(() => {
    getRooms().then((list) => {
      setRooms(list)
      const pre = list.find((r) => r.slug === params.get('room'))
      // n° d'unité conservé seulement s'il appartient bien à la catégorie demandée
      const u = getUnit(params.get('unit'))
      const unitNumber = pre && u && u.categoryId === pre.id && u.available ? u.number : null
      setForm((f) => ({ ...f, roomId: pre ? pre.id : f.roomId ?? list[0]?.id, unitNumber }))
      if (pre) setStep(1)
    })
  }, [params])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value }))
  const room = rooms.find((r) => r.id === form.roomId)
  const unit = form.unitNumber ? getUnit(form.unitNumber) : null
  const unitLabel = unit ? `N° ${unit.number} · ${ordinal(unit.floor)}` : 'Chambre attribuée à l’arrivée'
  const nights = nightsBetween(form.checkIn, form.checkOut)
  const subtotal = room ? room.pricePerNight * nights : 0
  const taxes = Math.round(subtotal * TAX_RATE)
  const total = subtotal + taxes
  const guests = form.adults + form.children

  const validate = () => {
    if (step === 0) {
      if (nights < 1) return 'La date de départ doit être après la date d’arrivée.'
      if (form.adults < 1) return 'Au moins un adulte est requis.'
    }
    if (step === 1) {
      if (!room) return 'Choisissez une suite.'
      if (guests > room.maxGuests) return `Cette suite accueille ${room.maxGuests} personnes maximum.`
    }
    if (step === 2) {
      if (!form.firstName.trim() || !form.lastName.trim()) return 'Nom et prénom requis.'
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Adresse e-mail invalide.'
      if (form.phone.replace(/\D/g, '').length < 9) return 'Numéro de téléphone invalide.'
    }
    return ''
  }

  const next = async () => {
    const msg = validate()
    setError(msg)
    if (msg) return
    if (step === 1) {
      setLoading(true)
      try {
        const res = await checkAvailability({ roomId: form.roomId, unitNumber: form.unitNumber, checkIn: form.checkIn, checkOut: form.checkOut })
        if (!res.available) return setError(form.unitNumber ? `La chambre n° ${form.unitNumber} est déjà réservée à ces dates.` : 'Suite indisponible à ces dates.')
      } catch (e) {
        return setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    setStep((s) => s + 1)
  }

  const submit = async () => {
    setLoading(true)
    setError('')
    try {
      const r = await createReservation({ ...form, totalPrice: total })
      setResult(r)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    return (
      <main className="booking booking--done">
        <motion.div className="confirm" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="confirm__seal">✦</div>
          <p className="kicker">Réservation confirmée</p>
          <h1 className="title">Merci, {result.firstName}</h1>
          <p className="lead">Votre code de confirmation</p>
          <p className="confirm__code">{result.confirmationCode}</p>
          <p className="muted">{room?.name}{unit ? ` · n° ${unit.number}` : ''} · du {form.checkIn} au {form.checkOut} · {formatMAD(total)}</p>
          <Link to="/" className="btn btn--gold">Retour à l’accueil</Link>
        </motion.div>
      </main>
    )
  }

  return (
    <motion.main className="booking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="booking__head">
        <p className="kicker">Réservation</p>
        <h1 className="title">Composez votre séjour</h1>
        <ol className="stepper">
          {steps.map((s, i) => (
            <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>
              <span><b>{i + 1}</b></span>{s}
            </li>
          ))}
        </ol>
      </div>

      <div className="booking__grid">
        <section className="panel">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.35 }}>
              {step === 0 && (
                <div className="fields">
                  <label>Arrivée<input type="date" min={iso(today)} value={form.checkIn} onChange={set('checkIn')} /></label>
                  <label>Départ<input type="date" min={form.checkIn} value={form.checkOut} onChange={set('checkOut')} /></label>
                  <label>Adultes<input type="number" min="1" max="8" value={form.adults} onChange={set('adults')} /></label>
                  <label>Enfants<input type="number" min="0" max="6" value={form.children} onChange={set('children')} /></label>
                  <p className="muted full">{nights} nuit{nights > 1 ? 's' : ''} · {guests} voyageur{guests > 1 ? 's' : ''}</p>
                </div>
              )}

              {step === 1 && (
                <div className="suite-pick">
                  <div className="viewer">
                    <Suspense fallback={<div className="viewer__loading">Chargement 3D…</div>}>
                      {room && <RoomInterior key={room.id} category={room} compact />}
                    </Suspense>
                    <span className="viewer__hint">Glissez pour explorer · {unitLabel}</span>
                  </div>
                  <div className="suite-list">
                    {rooms.map((r) => (
                      <button
                        key={r.id}
                        className={`suite-opt ${r.id === form.roomId ? 'on' : ''} ${guests > r.maxGuests ? 'off' : ''}`}
                        onClick={() => setForm((f) => ({ ...f, roomId: r.id, unitNumber: r.id === f.roomId ? f.unitNumber : null }))}
                        style={{ '--accent': r.palette.accent }}
                      >
                        <span className="suite-opt__dot" />
                        <span className="suite-opt__main">
                          <strong>{r.name}</strong>
                          <small>{r.size} m² · {r.view} · {r.maxGuests} pers. max</small>
                        </span>
                        <span className="suite-opt__price">{formatMAD(r.pricePerNight)}<small>/nuit</small></span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="fields">
                  <label>Prénom<input value={form.firstName} onChange={set('firstName')} autoComplete="given-name" /></label>
                  <label>Nom<input value={form.lastName} onChange={set('lastName')} autoComplete="family-name" /></label>
                  <label>E-mail<input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
                  <label>Téléphone<input type="tel" value={form.phone} onChange={set('phone')} placeholder="+212 6…" autoComplete="tel" /></label>
                  <label className="full">Demandes particulières<textarea rows="3" value={form.specialRequests} onChange={set('specialRequests')} placeholder="Lit bébé, arrivée tardive, allergie…" /></label>
                </div>
              )}

              {step === 3 && room && (
                <div className="review">
                  <h3>{room.name}</h3>
                  <dl>
                    <dt>Chambre</dt><dd>{unitLabel}</dd>
                    <dt>Dates</dt><dd>{form.checkIn} → {form.checkOut} ({nights} nuits)</dd>
                    <dt>Voyageurs</dt><dd>{form.adults} adulte(s), {form.children} enfant(s)</dd>
                    <dt>Client</dt><dd>{form.firstName} {form.lastName}</dd>
                    <dt>Contact</dt><dd>{form.email} · {form.phone}</dd>
                    {form.specialRequests && (<><dt>Demandes</dt><dd>{form.specialRequests}</dd></>)}
                  </dl>
                  <ul className="tags">{room.amenities.map((a) => <li key={a}>{a}</li>)}</ul>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && <p className="error">{error}</p>}

          <div className="actions">
            {step > 0 && <button className="btn btn--ghost" onClick={() => { setError(''); setStep((s) => s - 1) }}>Retour</button>}
            {step < 3 && <button className="btn btn--gold" onClick={next} disabled={loading}>{loading ? 'Vérification…' : 'Continuer'}</button>}
            {step === 3 && <button className="btn btn--gold" onClick={submit} disabled={loading}>{loading ? 'Envoi…' : 'Confirmer la réservation'}</button>}
          </div>
        </section>

        <aside className="summary">
          <p className="kicker">Récapitulatif</p>
          <h3>{room?.name ?? '—'}</h3>
          <p className="muted">{room?.tagline}</p>
          <p className="small" style={{ color: 'var(--gold-2)' }}>{unitLabel}</p>
          <div className="summary__row"><span>{nights} nuit(s) × {room ? formatMAD(room.pricePerNight) : '—'}</span><span>{formatMAD(subtotal)}</span></div>
          <div className="summary__row"><span>Taxes & services (10%)</span><span>{formatMAD(taxes)}</span></div>
          <div className="summary__row summary__total"><span>Total</span><span>{formatMAD(total)}</span></div>
          <p className="muted small">Annulation gratuite jusqu’à 72h avant l’arrivée.</p>
        </aside>
      </div>
    </motion.main>
  )
}
