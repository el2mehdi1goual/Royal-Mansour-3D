import { Link, NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'

export default function Navbar() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${solid ? 'nav--solid' : ''} ${open ? 'nav--open' : ''}`}>
      <Link to="/" className="brand" onClick={() => setOpen(false)}>
        <span className="brand__name">Royal Mansour</span>
        <span className="brand__city">Casablanca</span>
      </Link>
      <button className="nav__burger" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
        <span /><span />
      </button>
      <nav className="nav__links" onClick={() => setOpen(false)}>
        <NavLink to="/" end>La tour</NavLink>
        <a href="/#suites">Suites</a>
        <a href="/#experiences">Expériences</a>
        <NavLink to="/reservation" className="btn btn--gold btn--sm">Réserver</NavLink>
      </nav>
    </header>
  )
}
