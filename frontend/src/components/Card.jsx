import React, { useState, useEffect } from 'react';

const Card = ({ rank, suit, faceUp = true, size = 'md', isWinning = false, animated = false }) => {
    const [isFlipping, setIsFlipping] = useState(false);
    const [showFront, setShowFront] = useState(faceUp);

    // Trigger flip animation when faceUp changes
    useEffect(() => {
        if (animated && faceUp !== showFront) {
            setIsFlipping(true);
            setTimeout(() => {
                setShowFront(faceUp);
                setTimeout(() => setIsFlipping(false), 300);
            }, 300);
        } else {
            setShowFront(faceUp);
        }
    }, [faceUp, animated, showFront]);

    const suitSymbols = {
        'H': '♥',
        'D': '♦',
        'C': '♣',
        'S': '♠'
    };

    const suitColors = {
        'H': 'text-red-600',
        'D': 'text-red-600',
        'C': 'text-gray-900',
        'S': 'text-gray-900'
    };

    const sizes = {
        sm: 'w-20 h-28 text-sm',
        md: 'w-24 h-32 text-base',
        lg: 'w-32 h-44 text-xl'
    };

    const symbolSizes = {
        sm: 'text-xl',
        md: 'text-2xl',
        lg: 'text-4xl'
    };

    const centerSymbolSizes = {
        sm: 'text-5xl',
        md: 'text-6xl',
        lg: 'text-8xl'
    };

    if (!showFront) {
        return (
            <div className={`
                ${sizes[size]} 
                bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 
                rounded-xl 
                border-2 border-blue-500 
                card-shadow 
                flex items-center justify-center 
                relative overflow-hidden
                transition-transform hover:scale-105
                ${isFlipping ? 'animate-card-flip' : ''}
                ${animated ? 'animate-card-deal' : ''}
            `}>
                {/* Card back pattern */}
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(255,255,255,.1)_10px,rgba(255,255,255,.1)_20px)]"></div>
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent,transparent_10px,rgba(0,0,0,.1)_10px,rgba(0,0,0,.1)_20px)]"></div>
                </div>

                {/* Central pattern */}
                <div className="relative">
                    <div className="text-blue-200 text-5xl font-bold opacity-40">♠</div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-8 h-8 border-4 border-blue-300 rounded-full opacity-50"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`
            ${sizes[size]} 
            bg-gradient-to-br from-white via-gray-50 to-white
            rounded-xl 
            border-2 border-gray-400 
            card-shadow 
            p-2 
            flex flex-col justify-between 
            relative 
            transition-all duration-300
            hover:scale-105
            ${isWinning ? 'animate-glow ring-4 ring-yellow-400' : ''}
            ${isFlipping ? 'animate-card-flip' : ''}
            ${animated ? 'animate-card-deal' : ''}
        `}>
            {/* Top left corner */}
            <div className={`flex flex-col items-center ${suitColors[suit]} leading-tight`}>
                <span className={`font-bold ${size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-lg' : 'text-base'}`}>
                    {rank}
                </span>
                <span className={symbolSizes[size]}>
                    {suitSymbols[suit]}
                </span>
            </div>

            {/* Center suit symbol */}
            <div className={`
                absolute inset-0 
                flex items-center justify-center 
                ${suitColors[suit]} 
                opacity-15
                pointer-events-none
            `}>
                <span className={centerSymbolSizes[size]}>
                    {suitSymbols[suit]}
                </span>
            </div>

            {/* Bottom right corner (rotated) */}
            <div className={`
                flex flex-col items-center 
                ${suitColors[suit]} 
                self-end 
                transform rotate-180
                leading-tight
            `}>
                <span className={`font-bold ${size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-lg' : 'text-base'}`}>
                    {rank}
                </span>
                <span className={symbolSizes[size]}>
                    {suitSymbols[suit]}
                </span>
            </div>

            {/* Subtle shine effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent rounded-xl pointer-events-none"></div>
        </div>
    );
};

export default Card;

