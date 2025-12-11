import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { tournamentAPI } from '../services/api'

export default function Home() {
    const { data: tournaments, isLoading } = useQuery({
        queryKey: ['tournaments'],
        queryFn: async () => {
            const response = await tournamentAPI.getAll()
            return response.data
        },
    })

    const activeTournaments = tournaments?.filter(t => t.status !== 'completed') || []

    return (
        <div className="space-y-8">
            <div className="text-center">
                <h1 className="text-5xl font-bold text-white mb-4">
                    Welcome to PokerMania
                </h1>
                <p className="text-xl text-gray-300">
                    Manage your Texas Hold'em tournaments with style
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mt-12">
                <Link
                    to="/tournaments/new"
                    className="bg-gradient-to-br from-purple-600 to-pink-600 p-8 rounded-2xl shadow-2xl hover:scale-105 transition-transform"
                >
                    <div className="text-4xl mb-4">🎲</div>
                    <h2 className="text-2xl font-bold text-white mb-2">New Tournament</h2>
                    <p className="text-purple-100">Start a new poker tournament</p>
                </Link>

                <Link
                    to="/tournaments"
                    className="bg-gradient-to-br from-blue-600 to-cyan-600 p-8 rounded-2xl shadow-2xl hover:scale-105 transition-transform"
                >
                    <div className="text-4xl mb-4">🏆</div>
                    <h2 className="text-2xl font-bold text-white mb-2">Tournaments</h2>
                    <p className="text-blue-100">View all tournaments</p>
                </Link>

                <Link
                    to="/players"
                    className="bg-gradient-to-br from-green-600 to-emerald-600 p-8 rounded-2xl shadow-2xl hover:scale-105 transition-transform"
                >
                    <div className="text-4xl mb-4">👥</div>
                    <h2 className="text-2xl font-bold text-white mb-2">Players</h2>
                    <p className="text-green-100">Manage players</p>
                </Link>
            </div>

            {isLoading ? (
                <div className="text-center text-gray-400">Loading...</div>
            ) : activeTournaments.length > 0 ? (
                <div className="mt-12">
                    <h2 className="text-3xl font-bold text-white mb-6">Active Tournaments</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        {activeTournaments.map((tournament) => (
                            <Link
                                key={tournament.id}
                                to={`/tournaments/${tournament.id}`}
                                className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl hover:bg-white/20 transition-colors"
                            >
                                <h3 className="text-xl font-bold text-white mb-2">{tournament.name}</h3>
                                <div className="flex justify-between text-sm text-gray-300">
                                    <span>Buy-in: €{tournament.buy_in}</span>
                                    <span className="capitalize">{tournament.status.replace('_', ' ')}</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            ) : null}
        </div>
    )
}
