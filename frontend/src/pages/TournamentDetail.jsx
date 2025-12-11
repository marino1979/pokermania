import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tournamentAPI, matchAPI, playerAPI } from '../services/api'
import { useState } from 'react'

export default function TournamentDetail() {
    const { id } = useParams()
    const queryClient = useQueryClient()
    const [showCreateMatch, setShowCreateMatch] = useState(false)
    const [selectedPlayers, setSelectedPlayers] = useState([])

    const { data: tournament, isLoading: tournamentLoading } = useQuery({
        queryKey: ['tournament', id],
        queryFn: async () => {
            const response = await tournamentAPI.getById(id)
            return response.data
        },
    })

    const { data: matches, isLoading: matchesLoading } = useQuery({
        queryKey: ['matches', id],
        queryFn: async () => {
            const response = await matchAPI.getAll()
            return response.data.filter(m => m.tournament === parseInt(id))
        },
    })

    const { data: players } = useQuery({
        queryKey: ['players'],
        queryFn: async () => {
            const response = await playerAPI.getAll()
            return response.data
        },
    })

    const createMatchMutation = useMutation({
        mutationFn: async (playerIds) => {
            const response = await matchAPI.create({
                tournament: parseInt(id),
                players: playerIds
            })
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['matches'])
            setShowCreateMatch(false)
            setSelectedPlayers([])
        }
    })

    const startGameMutation = useMutation({
        mutationFn: async (matchId) => {
            return await matchAPI.startGame(matchId, {
                starting_chips: 1000,
                small_blind: 5,
                big_blind: 10,
                dealer_position: 0
            })
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['matches'])
        }
    })

    const handlePlayerToggle = (playerId) => {
        setSelectedPlayers(prev =>
            prev.includes(playerId)
                ? prev.filter(id => id !== playerId)
                : [...prev, playerId]
        )
    }

    const handleCreateMatch = () => {
        if (selectedPlayers.length < 2) {
            alert('Select at least 2 players')
            return
        }
        createMatchMutation.mutate(selectedPlayers)
    }

    if (tournamentLoading) {
        return <div className="text-center text-gray-400 py-12">Loading tournament...</div>
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <Link to="/tournaments" className="text-purple-400 hover:text-purple-300 mb-4 inline-block">
                        ← Back to Tournaments
                    </Link>
                    <h1 className="text-4xl font-bold text-white mb-2">{tournament?.name}</h1>
                    <p className="text-gray-300">
                        {tournament?.date && new Date(tournament.date).toLocaleDateString('it-IT', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </p>
                </div>
                <div className="text-right">
                    <div className="text-3xl font-bold text-purple-400 mb-2">€{tournament?.buy_in}</div>
                    <div className="text-sm text-gray-400 capitalize">{tournament?.status?.replace('_', ' ')}</div>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl">
                    <div className="text-gray-400 mb-2">Players</div>
                    <div className="text-3xl font-bold text-white">{tournament?.players?.length || 0}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl">
                    <div className="text-gray-400 mb-2">Mani</div>
                    <div className="text-3xl font-bold text-white">{matches?.length || 0}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl">
                    <div className="text-gray-400 mb-2">Prize Pool</div>
                    <div className="text-3xl font-bold text-white">
                        €{((tournament?.players?.length || 0) * parseFloat(tournament?.buy_in || 0)).toFixed(2)}
                    </div>
                </div>
            </div>

            {/* Create Match Dialog */}
            {showCreateMatch && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full border-2 border-purple-500">
                        <h3 className="text-2xl font-bold text-white mb-4">Crea Nuova Mano</h3>
                        <p className="text-gray-400 mb-4">Select players for this match (min 2):</p>

                        <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
                            {players?.map(player => (
                                <label
                                    key={player.id}
                                    className="flex items-center gap-3 p-3 bg-slate-700 rounded-lg cursor-pointer hover:bg-slate-600 transition-all"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedPlayers.includes(player.id)}
                                        onChange={() => handlePlayerToggle(player.id)}
                                        className="w-5 h-5"
                                    />
                                    <span className="text-white font-medium">{player.name}</span>
                                    <span className="text-gray-400 text-sm">({player.nickname})</span>
                                </label>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowCreateMatch(false)
                                    setSelectedPlayers([])
                                }}
                                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-bold rounded-lg transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateMatch}
                                disabled={selectedPlayers.length < 2 || createMatchMutation.isPending}
                                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {createMatchMutation.isPending ? 'Creando...' : `Crea Mano (${selectedPlayers.length})`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-white">Mani</h2>
                    <button
                        onClick={() => setShowCreateMatch(true)}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all transform hover:scale-105"
                    >
                        + Nuova Mano
                    </button>
                </div>

                {matchesLoading ? (
                    <div className="text-gray-400">Loading matches...</div>
                ) : matches?.length === 0 ? (
                    <div className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-8 rounded-xl text-center text-gray-400">
                        No matches yet. Create one to start playing!
                    </div>
                ) : (
                    <div className="space-y-4">
                        {matches?.map((match) => (
                            <div
                                key={match.id}
                                className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl hover:border-purple-400 transition-all"
                            >
                                <div className="flex justify-between items-center">
                                    <div>
                                        <div className="text-white font-semibold">Mano #{match.id}</div>
                                        <div className="text-sm text-gray-400">
                                            {match.round_name ? `Round: ${match.round_name}` : 'Not started'}
                                        </div>
                                        {match.pot > 0 && (
                                            <div className="text-sm text-yellow-400 mt-1">Pot: €{match.pot}</div>
                                        )}
                                    </div>
                                    <div className="flex gap-3">
                                        {match.round_name ? (
                                            <Link
                                                to={`/poker/${match.id}`}
                                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition-all transform hover:scale-105"
                                            >
                                                🎮 Play
                                            </Link>
                                        ) : (
                                            <button
                                                onClick={() => startGameMutation.mutate(match.id)}
                                                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all transform hover:scale-105"
                                                disabled={startGameMutation.isPending}
                                            >
                                                {startGameMutation.isPending ? 'Starting...' : '▶️ Start Game'}
                                            </button>
                                        )}
                                        {match.winner && (
                                            <div className="text-green-400 font-semibold flex items-center">
                                                🏆 Winner: {players?.find(p => p.id === match.winner)?.name || `Player #${match.winner}`}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}


