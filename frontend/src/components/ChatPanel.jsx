import React, { useState, useEffect, useRef } from 'react';

const ChatPanel = ({ currentPlayerName, matchId, minimizable = false }) => {
    const [messages, setMessages] = useState([
        { id: 1, sender: 'System', text: 'Welcome to the table! Good luck! 🍀', isSystem: true, time: new Date() }
    ]);
    const [newMessage, setNewMessage] = useState('');
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef(null);

    // Auto-scroll to bottom of chat
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isMinimized]);

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const msg = {
            id: Date.now(),
            sender: currentPlayerName,
            text: newMessage.trim(),
            isSystem: false,
            time: new Date()
        };

        setMessages(prev => [...prev, msg]);
        setNewMessage('');

        // In a real implementation, you would emit this via WebSocket here
    };

    const addEmoji = (emoji) => {
        setNewMessage(prev => prev + emoji);
    };

    const toggleMinimize = () => {
        if (minimizable) {
            setIsMinimized(!isMinimized);
        }
    };

    const getPlayerColor = (playerName) => {
        const colors = [
            'text-blue-400',
            'text-purple-400',
            'text-pink-400',
            'text-green-400',
            'text-yellow-400',
            'text-red-400',
            'text-cyan-400'
        ];
        // Simple hash for consistent color
        let hash = 0;
        for (let i = 0; i < playerName.length; i++) {
            hash = playerName.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    };

    return (
        <div className={`
            glass-morphism border-l border-white/10 
            flex flex-col transition-all duration-300
            ${isMinimized ? 'w-16' : 'w-full h-full'}
            relative
        `}>
            {/* Header */}
            <div
                className="p-3 border-b border-white/10 flex justify-between items-center cursor-pointer hover:bg-white/5"
                onClick={toggleMinimize}
            >
                {!isMinimized && <h3 className="text-white font-bold text-sm uppercase tracking-wider">💬 Table Chat</h3>}
                <button
                    className="text-gray-400 hover:text-white transition-colors p-1"
                >
                    {isMinimized ? '💬' : '➖'}
                </button>
            </div>

            {!isMinimized && (
                <>
                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0 custom-scrollbar">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`
                                    animate-fade-in
                                    ${msg.isSystem ? 'text-center my-2 opacity-80' : 'text-left'}
                                `}
                            >
                                {msg.isSystem ? (
                                    <span className="text-yellow-400 text-xs font-bold px-2 py-1 rounded bg-yellow-400/10 border border-yellow-400/20">
                                        {msg.text}
                                    </span>
                                ) : (
                                    <div className="flex flex-col">
                                        <div className="flex items-baseline gap-2">
                                            <span className={`text-xs font-bold ${getPlayerColor(msg.sender)}`}>
                                                {msg.sender}
                                            </span>
                                            <span className="text-[10px] text-gray-500">
                                                {msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <div className="text-gray-200 text-sm break-words bg-white/5 rounded-lg rounded-tl-none p-2 mt-1">
                                            {msg.text}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-3 border-t border-white/10 bg-black/20">
                        {/* Emoji Quick Bar */}
                        <div className="flex gap-2 mb-2 overflow-x-auto pb-1 no-scrollbar">
                            {['👍', '😊', '😎', '🔥', '💪', '🤔', '♠️', '♥️'].map(emoji => (
                                <button
                                    key={emoji}
                                    onClick={() => addEmoji(emoji)}
                                    className="text-lg hover:scale-125 transition-transform cursor-pointer"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleSendMessage} className="flex gap-2">
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Type a message..."
                                maxLength={200}
                                className="flex-1 bg-black/30 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 transition-colors"
                            />
                            <button
                                type="submit"
                                disabled={!newMessage.trim()}
                                className="bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg p-2 transition-colors"
                            >
                                ➤
                            </button>
                        </form>
                    </div>
                </>
            )}

            {/* Minimized View - Notification Badge */}
            {isMinimized && (
                <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full animate-pulse shadow-lg">
                    {messages.length}
                </div>
            )}
        </div>
    );
};

export default ChatPanel;
