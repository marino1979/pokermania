import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { tournamentAPI } from '../services/api'

export default function TournamentList() {
    const { data: tournaments, isLoading } = useQuery({
        queryKey: ['tournaments'],
        queryFn: async () => {
            const response = await tournamentAPI.getAll()
            return response.data
        },
    })

    const getStatusColor = (status) => {
        switch (status) {
            case 'open': return 'bg-green-500'
            case 'in_progress': return 'bg-yellow-500'
            case 'completed': return 'bg-gray-500'
            default: return 'bg-blue-500'
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-4xl font-bold text-white">Tournaments</h1>
                <Link
                    to="/tournaments/new"
                    className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-lg font-semibold hover:scale-105 transition-transform"
                >
                    + New Tournament
                </Link>
            </div>

            {isLoading ? (
                <div className="text-center text-gray-400 py-12">Loading tournaments...</div>
            ) : tournaments?.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-gray-400 mb-4">No tournaments yet</p>
                    <Link
                        to="/tournaments/new"
                        className="text-purple-400 hover:text-purple-300"
                    >
                        Create your first tournament
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4">
                    {tournaments?.map((tournament) => (
                        <Link
                            key={tournament.id}
                            to={`/tournaments/${tournament.id}`}
                            className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl hover:bg-white/20 transition-all hover:scale-[1.02]"
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold text-white mb-2">{tournament.name}</h2>
                                    <p className="text-gray-300">
                                        {new Date(tournament.date).toLocaleDateString('it-IT', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className={`${getStatusColor(tournament.status)} px-3 py-1 rounded-full text-white text-sm font-semibold mb-2`}>
                                        {tournament.status.replace('_', ' ').toUpperCase()}
                                    </div>
                                    <p className="text-2xl font-bold text-purple-400">€{tournament.buy_in}</p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
