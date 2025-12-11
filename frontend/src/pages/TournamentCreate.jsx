import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { tournamentAPI } from '../services/api'

export default function TournamentCreate() {
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [formData, setFormData] = useState({
        name: '',
        date: '',
        buy_in: '',
        status: 'open',
    })

    const createMutation = useMutation({
        mutationFn: (data) => tournamentAPI.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries(['tournaments'])
            navigate('/tournaments')
        },
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        createMutation.mutate(formData)
    }

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        })
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-bold text-white mb-8">Create New Tournament</h1>

            <form onSubmit={handleSubmit} className="bg-white/10 backdrop-blur-md border border-purple-500/20 p-8 rounded-2xl space-y-6">
                <div>
                    <label className="block text-white font-semibold mb-2">Tournament Name</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Friday Night Poker"
                    />
                </div>

                <div>
                    <label className="block text-white font-semibold mb-2">Date & Time</label>
                    <input
                        type="datetime-local"
                        name="date"
                        value={formData.date}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                </div>

                <div>
                    <label className="block text-white font-semibold mb-2">Buy-in (€)</label>
                    <input
                        type="number"
                        name="buy_in"
                        value={formData.buy_in}
                        onChange={handleChange}
                        required
                        step="0.01"
                        min="0"
                        className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="50.00"
                    />
                </div>

                <div>
                    <label className="block text-white font-semibold mb-2">Status</label>
                    <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>

                <div className="flex gap-4">
                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-lg font-semibold hover:scale-105 transition-transform disabled:opacity-50"
                    >
                        {createMutation.isPending ? 'Creating...' : 'Create Tournament'}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/tournaments')}
                        className="px-6 py-3 bg-white/10 text-white rounded-lg font-semibold hover:bg-white/20 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    )
}
