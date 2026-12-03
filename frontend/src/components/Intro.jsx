import { motion } from 'framer-motion'

// Rideau d'ouverture : deux battants dorés qui s'écartent.
export default function Intro() {
  return (
    <div className="intro" aria-hidden>
      <motion.div className="intro__panel intro__panel--l" initial={{ x: 0 }} animate={{ x: '-100%' }} transition={{ delay: 1.4, duration: 1.2, ease: [0.76, 0, 0.24, 1] }} />
      <motion.div className="intro__panel intro__panel--r" initial={{ x: 0 }} animate={{ x: '100%' }} transition={{ delay: 1.4, duration: 1.2, ease: [0.76, 0, 0.24, 1] }} />
      <motion.div className="intro__logo" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 1.8, times: [0, 0.3, 0.75, 1] }}>
        <span>RM</span>
      </motion.div>
    </div>
  )
}
