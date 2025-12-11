import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { playerAPI } from '../services/api'

export default function PlayerList() {
    const queryClient = useQueryClient()
    const [showForm, setShowForm] = useState(false)
    const [formData, setFormData] = useState({ name: '', nickname: '' })

    const { data: players, isLoading } = useQuery({
        queryKey: ['players'],
        queryFn: async () => {
            const response = await playerAPI.getAll()
            return response.data
        },
    })

    const createMutation = useMutation({
        mutationFn: (data) => playerAPI.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries(['players'])
            setFormData({ name: '', nickname: '' })
            setShowForm(false)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id) => playerAPI.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries(['players'])
        },
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        createMutation.mutate(formData)
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-4xl font-bold text-white">Players</h1>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-lg font-semibold hover:scale-105 transition-transform"
                >
                    {showForm ? 'Cancel' : '+ Add Player'}
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl space-y-4">
                    <div>
                        <label className="block text-white font-semibold mb-2">Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                            className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="John Doe"
                        />
                    </div>
                    <div>
                        <label className="block text-white font-semibold mb-2">Nickname (Optional)</label>
                        <input
                            type="text"
                            value={formData.nickname}
                            onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                            className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="The Shark"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-lg font-semibold hover:scale-105 transition-transform disabled:opacity-50"
                    >
                        {createMutation.isPending ? 'Adding...' : 'Add Player'}
                    </button>
                </form>
            )}

            {isLoading ? (
                <div className="text-center text-gray-400 py-12">Loading players...</div>
            ) : players?.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-gray-400 mb-4">No players yet</p>
                    <button
                        onClick={() => setShowForm(true)}
                        className="text-purple-400 hover:text-purple-300"
                    >
                        Add your first player
                    </button>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {players?.map((player) => (
                        <div
                            key={player.id}
                            className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-6 rounded-xl hover:bg-white/20 transition-colors"
                        >
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h3 className="text-xl font-bold text-white">{player.name}</h3>
                                    {player.nickname && (
                                        <p className="text-purple-400 italic">"{player.nickname}"</p>
                                    )}
                                </div>
                                <button
                                    onClick={() => deleteMutation.mutate(player.id)}
                                    className="text-red-400 hover:text-red-300 text-sm"
                                >
                                    Delete
                                </button>
                            </div>
                            <div className="text-sm text-gray-400">
                                Joined: {new Date(player.created_at).toLocaleDateString('it-IT')}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
