import React from 'react';

const Avatar = ({
    playerName = 'Player',
    imageUrl = null,
    status = 'active', // 'active', 'folded', 'all-in', 'sitting-out'
    size = 'md',
    online = true,
    showOnlineStatus = false
}) => {
    // Generate color from name
    const getColorFromName = (name) => {
        const colors = [
            'from-blue-500 to-blue-700',
            'from-purple-500 to-purple-700',
            'from-pink-500 to-pink-700',
            'from-green-500 to-green-700',
            'from-yellow-500 to-yellow-700',
            'from-red-500 to-red-700',
            'from-indigo-500 to-indigo-700',
            'from-teal-500 to-teal-700'
        ];
        const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return colors[hash % colors.length];
    };

    // Get initials from name
    const getInitials = (name) => {
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const sizes = {
        sm: 'w-10 h-10 text-sm',
        md: 'w-16 h-16 text-xl',
        lg: 'w-24 h-24 text-3xl'
    };

    const statusRings = {
        'active': 'ring-4 ring-green-500',
        'folded': 'ring-2 ring-gray-500',
        'all-in': 'ring-4 ring-red-500 animate-pulse',
        'sitting-out': 'ring-2 ring-gray-600 opacity-60'
    };

    const initials = getInitials(playerName);
    const gradientColor = getColorFromName(playerName);

    return (
        <div className="relative inline-block">
            {/* Avatar Circle */}
            <div className={`
                ${sizes[size]}
                ${statusRings[status]}
                rounded-full
                overflow-hidden
                relative
                transition-all duration-300
                elevated-shadow
            `}>
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={playerName}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className={`
                        w-full h-full
                        bg-gradient-to-br ${gradientColor}
                        flex items-center justify-center
                        text-white font-bold
                    `}>
                        {initials}
                    </div>
                )}

                {/* Overlay for status */}
                {status === 'sitting-out' && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">AWAY</span>
                    </div>
                )}
            </div>

            {/* Online Status Indicator */}
            {showOnlineStatus && (
                <div className={`
                    absolute bottom-0 right-0
                    w-3 h-3 md:w-4 md:h-4
                    ${online ? 'bg-green-500' : 'bg-gray-500'}
                    rounded-full
                    border-2 border-white
                    ${online ? 'animate-pulse' : ''}
                `}></div>
            )}

            {/* All-in badge */}
            {status === 'all-in' && (
                <div className="absolute -top-1 -right-1 bg-red-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full border border-red-400 shadow-lg">
                    ALL-IN
                </div>
            )}
        </div>
    );
};

export default Avatar;
