import React, { useEffect, useState } from 'react';
import PlayerSeat from './PlayerSeat';
import Card from './Card';
import ActionPanel from './ActionPanel';
import ChatPanel from './ChatPanel';
import ChipStack from './ChipStack';
import api from '../services/api';

const PokerTable = ({ matchId, currentUserId }) => {
    const [match, setMatch] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch match state
    const fetchMatch = async () => {
        try {
            const response = await api.get(`/matches/${matchId}/`);
            setMatch(response.data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMatch();

        // Poll for updates every 2 seconds
        const interval = setInterval(() => {
            fetchMatch();
        }, 2000);

        // Stop polling after showdown (but allow current fetch to complete)
        if (match?.round_name === 'showdown') {
            setTimeout(() => clearInterval(interval), 3000);
        }

        return () => clearInterval(interval);
    }, [matchId, match?.round_name]);

    // Handle player action (manual control mode - can control any player)
    const handleAction = async (action, amount = 0, playerId = null) => {
        const targetPlayerId = playerId || currentUserId;
        try {
            if (action === 'sit_out') {
                await api.post(`/matches/${matchId}/toggle_sit_out/`, {
                    player_id: targetPlayerId
                });
            } else if (action === 'request_time') {
                await api.post(`/matches/${matchId}/request_time/`, {
                    player_id: targetPlayerId
                });
            } else {
                await api.post(`/matches/${matchId}/player_action/`, {
                    player_id: targetPlayerId,
                    type: action,
                    amount: amount
                });
            }
            // Refresh immediately after action
            await fetchMatch();
        } catch (err) {
            alert(`Error: ${err.response?.data?.error || err.message}`);
        }
    };

    const parseCard = (cardStr) => {
        if (!cardStr) return { rank: '?', suit: 'S' };
        if (cardStr.length === 2) {
            return { rank: cardStr[0], suit: cardStr[1] };
        }
        return { rank: cardStr.slice(0, -1), suit: cardStr.slice(-1) };
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-white text-2xl">Loading table...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-red-500 text-2xl">Error: {error}</div>
            </div>
        );
    }

    if (!match) return null;

    // Debug logging
    console.log('Match data:', match);
    console.log('Player states:', match.player_states);

    const players = Object.entries(match.player_states || {}).map(([id, state]) => ({
        id,
        ...state
    }));

    console.log('Parsed players:', players);

    // If no players, show message and Start Game button
    if (players.length === 0) {
        const handleStartGame = async () => {
            console.log('Start Game button clicked for match:', matchId);
            try {
                console.log('Sending start_game request...');
                const response = await api.post(`/matches/${matchId}/start_game/`, {
                    starting_chips: 1000,
                    small_blind: 5,
                    big_blind: 10,
                    dealer_position: 0
                });
                console.log('Start game response:', response);
                console.log('Response data:', response.data);
                await fetchMatch();
            } catch (err) {
                console.error('Error starting game:', err);
                console.error('Error response:', err.response);
                console.error('Error data:', err.response?.data);
                console.error('Error status:', err.response?.status);
                alert('Error starting game: ' + (err.response?.data?.error || err.message));
            }
        };

        return (
            <div className="flex items-center justify-center h-screen bg-slate-900">
                <div className="text-center p-8 bg-slate-800 rounded-xl border border-purple-500/30 shadow-2xl max-w-md">
                    <div className="text-6xl mb-6">🃏</div>
                    <h2 className="text-white text-3xl font-bold mb-4">Ready to Play?</h2>
                    <p className="text-gray-400 mb-8">
                        This match has been created but hasn't started yet.
                        Click below to deal the cards and begin!
                    </p>
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            console.log('Button onClick triggered');
                            handleStartGame();
                        }}
                        className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-bold text-xl rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-green-500/20 cursor-pointer"
                    >
                        ▶️ Start Game
                    </button>
                    <div className="mt-6 text-sm text-gray-500">
                        Match ID: #{matchId}
                    </div>
                </div>
            </div>
        );
    }

    const currentPlayer = players.find(p => p.id === String(currentUserId));
    const isMyTurn = match.current_turn === currentUserId;
    const currentBet = Math.max(...players.map(p => p.current_bet || 0));
    const minRaise = currentBet + (match.big_blind || 10);

    // Position players around table (simplified for 2-6 players)
    const getPlayerPosition = (index, total) => {
        if (total <= 2) return index === 0 ? 'bottom' : 'top';
        if (total === 3) return ['bottom', 'top-left', 'top-right'][index];
        if (total === 4) return ['bottom', 'left', 'top', 'right'][index];
        if (total === 5) return ['bottom', 'left', 'top-left', 'top-right', 'right'][index];
        return ['bottom', 'left', 'top-left', 'top', 'top-right', 'right'][index];
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
            <div className="flex flex-col lg:flex-row gap-4 max-w-[1920px] mx-auto">
                {/* Main Table Area */}
                <div className="flex-1 flex flex-col gap-4">
                    {/* Poker Table */}
                    <div className="relative w-full">
                        {/* Table with proper aspect ratio */}
                        <div className="relative w-full mx-auto max-w-5xl">
                            <div className="relative w-full" style={{ paddingBottom: '65%' }}>
                                {/* Wood Border */}
                                <div className="absolute inset-0 wood-texture rounded-[50%] p-6 shadow-2xl">
                                    {/* Felt Surface */}
                                    <div className="relative w-full h-full felt-texture rounded-[50%] shadow-inner p-6">

                                        {/* Center Area */}
                                        <div className="absolute inset-0 flex items-center justify-center z-0">
                                            <div className="flex flex-col items-center gap-4">
                                                {/* Pot */}
                                                <ChipStack amount={match.pot} size="md" />

                                                {/* Community Cards */}
                                                <div className="flex gap-2 flex-wrap justify-center">
                                                    {match.community_cards && match.community_cards.length > 0 ? (
                                                        match.community_cards.map((cardStr, idx) => {
                                                            const card = parseCard(cardStr);
                                                            return (
                                                                <Card
                                                                    key={idx}
                                                                    rank={card.rank}
                                                                    suit={card.suit}
                                                                    faceUp={true}
                                                                    size="sm"
                                                                />
                                                            );
                                                        })
                                                    ) : (
                                                        <div className="text-white/30 text-sm font-bold uppercase">
                                                            {match.round_name === 'preflop' ? 'Preflop' : 'Waiting...'}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Round Badge */}
                                                <div className="glass-morphism px-3 py-1 rounded-full">
                                                    <span className="text-white text-xs font-bold uppercase">{match.round_name}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Players */}
                                        {players.map((player, idx) => {
                                            const position = getPlayerPosition(idx, players.length);
                                            const isDealer = match.dealer_position === idx;
                                            const isCurrent = match.current_turn === Number(player.id);

                                            // Clean positions
                                            const positionStyles = {
                                                bottom: 'bottom-4 left-1/2 -translate-x-1/2',
                                                top: 'top-4 left-1/2 -translate-x-1/2',
                                                left: 'left-4 top-1/2 -translate-y-1/2',
                                                right: 'right-4 top-1/2 -translate-y-1/2',
                                                'top-left': 'top-12 left-8',
                                                'top-right': 'top-12 right-8'
                                            };

                                            return (
                                                <div
                                                    key={player.id}
                                                    className={`absolute ${positionStyles[position]} transform z-10`}
                                                >
                                                    <PlayerSeat
                                                        player={player}
                                                        isCurrentTurn={isCurrent}
                                                        isDealer={isDealer}
                                                        showCards={true}
                                                        position={position}
                                                        communityCards={match.community_cards || []}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Action Panel & Game Info */}
                    <div className="space-y-3">
                        {/* Current Turn & Actions */}
                        {match.current_turn && match.round_name !== 'showdown' && (
                            <div className="glass-morphism rounded-xl p-4 border border-purple-500/30">
                                <div className="text-center text-yellow-400 text-sm font-bold mb-3">
                                    🎮 {players.find(p => Number(p.id) === match.current_turn)?.name || 'Unknown'}'s Turn
                                </div>
                                {(() => {
                                    const turnPlayer = players.find(p => Number(p.id) === match.current_turn);
                                    const turnPlayerBet = turnPlayer?.current_bet || 0;
                                    const toCall = currentBet - turnPlayerBet;
                                    const minRaiseAmount = toCall + parseFloat(match.big_blind || 10);

                                    return (
                                        <ActionPanel
                                            currentPlayer={turnPlayer}
                                            currentBet={currentBet}
                                            minRaise={minRaiseAmount}
                                            onAction={(action, amount) => handleAction(action, amount, match.current_turn)}
                                            disabled={false}
                                        />
                                    );
                                })()}
                            </div>
                        )}

                        {/* Game Info */}
                        <div className="glass-morphism rounded-xl p-3 border border-slate-600">
                            <div className="grid grid-cols-4 gap-2 text-xs">
                                <div className="text-center">
                                    <div className="text-gray-400">SB</div>
                                    <div className="text-white font-bold">€{match.small_blind}</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-gray-400">BB</div>
                                    <div className="text-white font-bold">€{match.big_blind}</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-gray-400">Pot</div>
                                    <div className="text-yellow-400 font-bold">€{match.pot}</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-gray-400">Round</div>
                                    <div className="text-white font-bold uppercase">{match.round_name}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Chat Panel */}
                <div className="w-full lg:w-80 lg:max-w-sm shrink-0">
                    <ChatPanel
                        currentPlayerName={players.find(p => Number(p.id) === currentUserId)?.name || 'You'}
                        matchId={matchId}
                        minimizable={true}
                    />
                </div>
            </div>
        </div>
    );
};

export default PokerTable;
