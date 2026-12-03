import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Explorer from './pages/Explorer'
import Reservation from './pages/Reservation'
import NotFound from './components/NotFound'
import RoomView from './pages/RoomView'

export default function App() {
  const location = useLocation()
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  return (
    <>
      <Navbar />
      <AnimatePresence mode="wait">
        {/* la tour et ses étages partagent la même scène 3D : même clé, pas de remontage */}
        <Routes location={location} key={location.pathname === '/' || location.pathname.startsWith('/etage/') ? 'tour' : location.pathname}>
          <Route path="/" element={<Explorer />} />
          <Route path="/reservation" element={<Reservation />} />
          <Route path="/etage/:n" element={<Explorer />} />
          <Route path="/chambre/:numero" element={<RoomView />} />
          <Route path="*" element={<NotFound title="Page introuvable" text="Cette adresse ne mène nulle part dans le palais." />} />
        </Routes>
      </AnimatePresence>
      <Footer />
    </>
  )
}
