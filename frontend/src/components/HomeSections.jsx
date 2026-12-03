import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import { categories, floors, getCategory } from '../data/hotel'
import { experiences } from '../data/rooms'
import { formatMAD } from '../services/api'

const groups = [
  { key: 'room', title: 'Chambres', text: '45 Deluxe, 39 Premier et 9 Corner, du 6ᵉ au 15ᵉ étage.' },
  { key: 'suite', title: 'Suites', text: '12 Junior Deluxe, 18 Junior Premier et 9 Executive.' },
  { key: 'signature', title: 'Suites Signature', text: '6 suites Signature, 6 Privilège et la suite Vintage, du 16ᵉ au 19ᵉ.' },
  { key: 'exceptional', title: 'Suites d’exception', text: 'Prestige et Grand Duplex, Suite Princière et Suite Royale de 1 200 m².' },
]

export default function HomeSections() {
  return (
    <>
      <section id="suites" className="section section--dark">
        <Reveal className="section__head">
          <p className="kicker">149 hébergements</p>
          <h2 className="title">Chambres & Suites</h2>
          <p className="lead muted">Le charme des années 50, des marbres, du laiton et des pièces mid-century iconiques.</p>
        </Reveal>
        <div className="cards">
          {groups.map((g, i) => {
            const list = categories.filter((c) => c.group === g.key)
            const from = Math.min(...list.map((c) => c.pricePerNight))
            const firstFloor = floors.find((f) => f.units.some((u) => getCategory(u.categoryId).group === g.key))
            const c = list[0]
            return (
              <Reveal key={g.key} delay={i * 0.1}>
                <article className="card" style={{ '--accent': c.palette.accent, '--fabric': c.palette.fabric }}>
                  <div className="card__art">
                    <div className="card__arch" />
                    <span className="card__size">{Math.min(...list.map((x) => x.size))}–{Math.max(...list.map((x) => x.size))} m²</span>
                  </div>
                  <div className="card__body">
                    <h3>{g.title}</h3>
                    <p className="muted">{g.text}</p>
                    <ul className="tags">{list.slice(0, 4).map((x) => <li key={x.id}>{x.name.replace(/^(Chambre|Suite) /, '')}</li>)}</ul>
                    <div className="card__foot">
                      <span><small>à partir de</small> {formatMAD(from)}</span>
                      <Link to={`/etage/${firstFloor.number}`} className="link-gold">Voir en 3D →</Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section id="experiences" className="section section--zellige">
        <Reveal className="section__head">
          <p className="kicker">L’art de recevoir</p>
          <h2 className="title">Expériences</h2>
        </Reveal>
        <div className="exp-grid">
          {experiences.map((e, i) => (
            <Reveal key={e.title} delay={i * 0.12}>
              <div className="exp">
                <span className="exp__icon">{e.icon}</span>
                <h3>{e.title}</h3>
                <p className="muted">{e.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section cta">
        <Reveal>
          <p className="kicker">Votre séjour</p>
          <h2 className="title">La ville blanche vous attend</h2>
          <Link to="/reservation" className="btn btn--gold btn--lg">Commencer la réservation</Link>
        </Reveal>
      </section>
    </>
  )
}
