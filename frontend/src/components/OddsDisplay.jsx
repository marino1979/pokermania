import React from 'react';

const OddsDisplay = ({ winProbability, playerName }) => {
    const getColor = (odds) => {
        if (odds >= 70) return 'bg-green-500';
        if (odds >= 40) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    const barColor = getColor(winProbability);

    return (
        <div className="w-full">
            <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-gray-300 font-medium">{playerName}</span>
                <span className="text-white font-bold">{winProbability}%</span>
            </div>
            <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden border border-gray-600">
                <div
                    className={`h-full ${barColor} transition-all duration-500 ease-out flex items-center justify-end pr-1`}
                    style={{ width: `${winProbability}%` }}
                >
                    {winProbability > 15 && (
                        <span className="text-[10px] text-white font-bold drop-shadow">
                            {winProbability}%
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OddsDisplay;
