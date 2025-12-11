import { Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import TournamentList from './pages/TournamentList'
import TournamentDetail from './pages/TournamentDetail'
import TournamentCreate from './pages/TournamentCreate'
import PlayerList from './pages/PlayerList'
import PokerGame from './pages/PokerGame'

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <nav className="bg-black/30 backdrop-blur-md border-b border-purple-500/20">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
              ♠️ PokerMania
            </Link>
            <div className="flex gap-6">
              <Link to="/" className="text-gray-300 hover:text-purple-400 transition-colors">
                Home
              </Link>
              <Link to="/tournaments" className="text-gray-300 hover:text-purple-400 transition-colors">
                Tournaments
              </Link>
              <Link to="/players" className="text-gray-300 hover:text-purple-400 transition-colors">
                Players
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tournaments" element={<TournamentList />} />
          <Route path="/tournaments/new" element={<TournamentCreate />} />
          <Route path="/tournaments/:id" element={<TournamentDetail />} />
          <Route path="/players" element={<PlayerList />} />
          <Route path="/poker/:matchId" element={<PokerGame />} />
        </Routes>
      </main>
    </div>
  )
}

export default App

