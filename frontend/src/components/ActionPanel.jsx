import React, { useState } from 'react';

const ActionPanel = ({
    currentPlayer,
    currentBet,
    minRaise,
    onAction,
    disabled = false
}) => {
    const [raiseAmount, setRaiseAmount] = useState(minRaise || 0);
    const [showRaiseInput, setShowRaiseInput] = useState(false);

    const playerBet = currentPlayer?.current_bet || 0;
    const playerChips = currentPlayer?.chips || 0;
    const toCall = currentBet - playerBet;
    const canCheck = toCall === 0;
    const canRaise = playerChips > toCall;

    const handleAction = (action, amount = 0) => {
        onAction(action, amount);
        setShowRaiseInput(false);
        setRaiseAmount(minRaise || 0);
    };

    if (disabled || !currentPlayer) {
        return null;
    }

    return (
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg p-4 border-2 border-green-400 shadow-lg shadow-green-400/50">
            <div className="flex flex-col gap-3">
                {/* Action Buttons */}
                <div className="flex gap-2 flex-wrap">
                    {/* Fold */}
                    <button
                        onClick={() => handleAction('fold')}
                        className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                        Fold
                    </button>

                    {/* Check / Call */}
                    {canCheck ? (
                        <button
                            onClick={() => handleAction('check')}
                            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                        >
                            Check
                        </button>
                    ) : (
                        <button
                            onClick={() => handleAction('call', toCall)}
                            className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                            disabled={playerChips < toCall}
                        >
                            Call €{toCall}
                        </button>
                    )}

                    {/* Bet/Raise */}
                    {canRaise && (
                        <button
                            onClick={() => setShowRaiseInput(!showRaiseInput)}
                            className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                        >
                            {currentBet === 0 ? 'Bet' : 'Raise'}
                        </button>
                    )}

                    {/* All-In */}
                    <button
                        onClick={() => handleAction('raise', playerChips)}
                        className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                        All-In €{playerChips}
                    </button>
                </div>

                {/* Raise Input */}
                {showRaiseInput && (
                    <div className="flex items-center gap-3 p-3 bg-slate-700 rounded-lg">
                        <label className="text-white font-bold text-sm">Amount:</label>
                        <input
                            type="range"
                            min={minRaise}
                            max={playerChips}
                            value={Math.min(Math.max(raiseAmount, minRaise), playerChips)}
                            onChange={(e) => setRaiseAmount(Number(e.target.value))}
                            className="flex-1"
                        />
                        <input
                            type="number"
                            min={minRaise}
                            max={playerChips}
                            value={Math.min(Math.max(raiseAmount, minRaise), playerChips)}
                            onChange={(e) => {
                                const val = Number(e.target.value);
                                if (val <= playerChips) {
                                    setRaiseAmount(val);
                                }
                            }}
                            className="w-24 px-3 py-2 bg-slate-600 text-white rounded border border-slate-500 focus:border-yellow-400 focus:outline-none"
                        />
                        <button
                            onClick={() => handleAction('raise', Math.min(Math.max(raiseAmount, minRaise), playerChips))}
                            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded transition-all"
                        >
                            {currentBet === 0 ? 'Bet' : 'Raise'} €{Math.min(Math.max(raiseAmount, minRaise), playerChips)}
                        </button>
                    </div>
                )}

                {/* Additional Actions */}
                <div className="flex gap-2 pt-2 border-t border-slate-600">
                    <button
                        onClick={() => onAction('sit_out')}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-bold rounded transition-all"
                    >
                        {currentPlayer?.is_sit_out ? 'Return' : 'Sit Out'}
                    </button>

                    {currentPlayer?.time_bank > 0 && (
                        <button
                            onClick={() => onAction('request_time')}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded transition-all"
                        >
                            Time Bank ({currentPlayer.time_bank}s)
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ActionPanel;
