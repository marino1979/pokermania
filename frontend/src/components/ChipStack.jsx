import React from 'react';

const ChipStack = ({ amount = 0, position = 'center', animated = false, size = 'md' }) => {
    // Chip denominations and colors
    const chipTypes = [
        { value: 500, color: 'bg-purple-600', border: 'border-purple-400', label: '500' },
        { value: 100, color: 'bg-gray-900', border: 'border-gray-700', label: '100' },
        { value: 25, color: 'bg-green-600', border: 'border-green-400', label: '25' },
        { value: 10, color: 'bg-blue-600', border: 'border-blue-400', label: '10' },
        { value: 5, color: 'bg-red-600', border: 'border-red-400', label: '5' },
        { value: 1, color: 'bg-gray-100', border: 'border-gray-300', label: '1', textColor: 'text-gray-900' }
    ];

    // Calculate optimal chip distribution
    const calculateChips = (total) => {
        const distribution = [];
        let remaining = total;

        for (const chip of chipTypes) {
            const count = Math.floor(remaining / chip.value);
            if (count > 0) {
                distribution.push({ ...chip, count: Math.min(count, 10) }); // Max 10 chips per stack
                remaining -= count * chip.value;
            }
        }

        return distribution;
    };

    const chipStacks = calculateChips(amount);

    const sizes = {
        sm: { width: 'w-8', height: 'h-2', text: 'text-[8px]', offset: 1 },
        md: { width: 'w-12', height: 'h-3', text: 'text-[10px]', offset: 2 },
        lg: { width: 'w-16', height: 'h-4', text: 'text-xs', offset: 3 }
    };

    const sizeConfig = sizes[size];

    if (amount === 0) return null;

    return (
        <div className={`flex items-end justify-center gap-1 ${animated ? 'animate-chip-slide' : ''}`}>
            {chipStacks.map((stack, stackIdx) => (
                <div key={stackIdx} className="relative flex flex-col items-center">
                    {/* Chip Stack */}
                    <div className="relative flex flex-col-reverse items-center">
                        {Array.from({ length: Math.min(stack.count, 5) }).map((_, chipIdx) => (
                            <div
                                key={chipIdx}
                                className={`
                                    ${sizeConfig.width} ${sizeConfig.height}
                                    ${stack.color} ${stack.border}
                                    border-2 rounded-full
                                    chip-shadow
                                    relative
                                    transition-transform hover:scale-110
                                `}
                                style={{
                                    marginTop: chipIdx > 0 ? `-${sizeConfig.offset}px` : '0',
                                    zIndex: chipIdx
                                }}
                            >
                                {/* Chip value label - only on top chip */}
                                {chipIdx === Math.min(stack.count, 5) - 1 && (
                                    <div className={`
                                        absolute inset-0 
                                        flex items-center justify-center
                                        ${stack.textColor || 'text-white'}
                                        font-numbers font-bold
                                        ${sizeConfig.text}
                                    `}>
                                        {stack.label}
                                    </div>
                                )}
                                
                                {/* Chip edge pattern */}
                                <div className="absolute inset-0 rounded-full overflow-hidden opacity-30">
                                    <div className="absolute inset-0 border-dashed border border-white/30 rounded-full"></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Count badge if more than 5 chips */}
                    {stack.count > 5 && (
                        <div className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center border border-yellow-300 z-10">
                            {stack.count}
                        </div>
                    )}
                </div>
            ))}

            {/* Total amount label */}
            <div className="absolute -bottom-5 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                <span className="text-yellow-400 font-numbers font-bold text-sm bg-black/50 px-2 py-0.5 rounded-full">
                    €{amount}
                </span>
            </div>
        </div>
    );
};

export default ChipStack;
