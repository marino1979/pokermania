import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tournamentAPI } from '../services/api';
import PokerTable from '../components/PokerTable';

const PokerGame = () => {
    const { matchId } = useParams();
    const navigate = useNavigate();

    // For demo purposes, using player ID 1
    // In production, this would come from authentication
    const currentUserId = 1;

    return (
        <div>
            <button
                onClick={() => navigate(-1)}
                className="absolute top-4 left-4 z-50 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-all"
            >
                ← Back
            </button>
            <PokerTable matchId={matchId} currentUserId={currentUserId} />
        </div>
    );
};

export default PokerGame;
