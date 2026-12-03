import { Link } from 'react-router-dom'

export default function NotFound({ title, text }) {
  return (
    <main className="notfound">
      <p className="kicker">Introuvable</p>
      <h1 className="title">{title}</h1>
      <p className="lead muted">{text}</p>
      <Link to="/" className="btn btn--gold">← Revenir à la tour</Link>
    </main>
  )
}
