import React from 'react';
import Card from './Card';
import Avatar from './Avatar';
import ChipStack from './ChipStack';

const PlayerSeat = ({
    player,
    isCurrentTurn,
    isDealer,
    showCards = false,
    position = 'bottom',
    communityCards = []
}) => {
    const { name, chips, current_bet, hand, folded, is_all_in, is_sit_out, time_bank } = player;

    // Determine avatar status
    const getAvatarStatus = () => {
        if (is_sit_out) return 'sitting-out';
        if (is_all_in) return 'all-in';
        if (folded) return 'folded';
        if (isCurrentTurn) return 'active';
        return 'active';
    };

    const parseCard = (cardStr) => {
        if (cardStr.length === 2) {
            return { rank: cardStr[0], suit: cardStr[1] };
        }
        return { rank: cardStr.slice(0, -1), suit: cardStr.slice(-1) };
    };

    // Simple hand evaluation
    const evaluateHand = (playerHand, community) => {
        if (!playerHand || !community || community.length < 3) return '';

        const allCards = [...playerHand, ...community];
        const ranks = allCards.map(c => parseCard(c).rank);
        const suits = allCards.map(c => parseCard(c).suit);

        const rankCounts = {};
        ranks.forEach(r => rankCounts[r] = (rankCounts[r] || 0) + 1);
        const counts = Object.values(rankCounts).sort((a, b) => b - a);

        const isFlush = suits.some(s => suits.filter(suit => suit === s).length >= 5);

        if (counts[0] === 4) return '🔥 Quads';
        if (counts[0] === 3 && counts[1] === 2) return '🏠 Full';
        if (isFlush) return '💎 Flush';
        if (counts[0] === 3) return '🎯 Trips';
        if (counts[0] === 2 && counts[1] === 2) return '👥 2 Pair';
        if (counts[0] === 2) return '👫 Pair';

        return '';
    };

    // Chip position based on player position
    const chipPositionClasses = {
        bottom: 'top-0 left-1/2 transform -translate-x-1/2 -translate-y-full mt-[-15px]',
        top: 'bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full mb-[-15px]',
        left: 'right-0 top-1/2 transform translate-x-full -translate-y-1/2 mr-[-15px]',
        right: 'left-0 top-1/2 transform -translate-x-full -translate-y-1/2 ml-[-15px]',
        'top-left': 'bottom-0 right-0 transform translate-x-1/2 translate-y-1/2',
        'top-right': 'bottom-0 left-0 transform -translate-x-1/2 translate-y-1/2'
    };

    return (
        <div className="relative flex flex-col items-center gap-1 max-w-[130px]">
            {/* Dealer Button */}
            {isDealer && (
                <div className="absolute -top-1 -left-1 w-6 h-6 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full border-2 border-yellow-200 flex items-center justify-center text-[10px] font-bold shadow-lg z-50">
                    <span className="text-gray-900">D</span>
                </div>
            )}

            {/* Avatar */}
            <div className="relative z-20">
                <Avatar
                    playerName={name}
                    status={getAvatarStatus()}
                    size="sm"
                    showOnlineStatus={false}
                    online={!is_sit_out}
                />
            </div>

            {/* Player Info Card */}
            <div className={`
                glass-morphism
                rounded-lg p-1.5 min-w-[110px]
                border 
                ${isCurrentTurn ? 'border-green-400 ring-1 ring-green-400/50' : 'border-white/20'}
                transition-all duration-300
                ${folded ? 'opacity-60' : ''}
                relative
            `}>
                {/* Name */}
                <div className="text-white font-bold text-[10px] truncate text-center mb-0.5">
                    {name}
                </div>

                {/* Chips */}
                <div className="text-yellow-400 font-bold text-[11px] text-center">
                    €{chips}
                </div>

                {/* Status Badges */}
                {(is_all_in || folded || is_sit_out) && (
                    <div className="flex gap-0.5 justify-center mt-0.5">
                        {is_all_in && (
                            <span className="px-1 py-0.5 bg-red-600 text-white text-[8px] font-bold rounded uppercase">
                                ALL-IN
                            </span>
                        )}
                        {folded && (
                            <span className="px-1 py-0.5 bg-gray-600 text-white text-[8px] font-bold rounded uppercase">
                                FOLD
                            </span>
                        )}
                        {is_sit_out && (
                            <span className="px-1 py-0.5 bg-gray-700 text-gray-300 text-[8px] font-bold rounded uppercase">
                                AWAY
                            </span>
                        )}
                    </div>
                )}

                {/* Time Bank */}
                {isCurrentTurn && time_bank !== undefined && (
                    <div className="mt-1">
                        <div className="w-full bg-gray-700 rounded-full h-0.5">
                            <div
                                className="bg-green-500 h-0.5 rounded-full transition-all duration-1000"
                                style={{ width: `${(time_bank / 30) * 100}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Hand Evaluation */}
            {!folded && communityCards.length >= 3 && hand && hand.length === 2 && evaluateHand(hand, communityCards) && (
                <div className="glass-morphism px-1.5 py-0.5 rounded-full border border-purple-400/30">
                    <span className="text-purple-300 text-[8px] font-bold">
                        {evaluateHand(hand, communityCards)}
                    </span>
                </div>
            )}

            {/* Player Cards */}
            {hand && hand.length > 0 && (
                <div className="flex gap-0.5 mt-0.5">
                    {hand.map((cardStr, idx) => {
                        const card = parseCard(cardStr);
                        return (
                            <Card
                                key={idx}
                                rank={card.rank}
                                suit={card.suit}
                                faceUp={showCards}
                                size="sm"
                            />
                        );
                    })}
                </div>
            )}

            {/* Bet Chips */}
            {current_bet > 0 && (
                <div className={`absolute ${chipPositionClasses[position] || chipPositionClasses.bottom} z-30`}>
                    <ChipStack
                        amount={current_bet}
                        size="sm"
                    />
                </div>
            )}
        </div>
    );
};

export default PlayerSeat;
