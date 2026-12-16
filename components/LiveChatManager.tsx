import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    MessageSquare, 
    X, 
    Send, 
    User, 
    Clock, 
    Globe, 
    CheckCircle2, 
    AlertCircle,
    MoreVertical,
    Search,
    Filter,
    ArrowLeft,
    Shield,
    ExternalLink
} from 'lucide-react';
import { ChatSession, ChatMessage } from '../types';
import { db, collection, doc, updateDoc, arrayUnion, onSnapshot, query, orderBy } from '../src/weverify/src/services/storage';

interface LiveChatManagerProps {
    sessions: ChatSession[];
    currentUser: any;
    onClose: () => void;
}

export const LiveChatManager: React.FC<LiveChatManagerProps> = ({ sessions, currentUser, onClose }) => {
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState<'all' | 'pending' | 'active' | 'closed'>('all');
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const selectedSession = sessions.find(s => s.id === selectedSessionId);
    
    const activeChatsCount = sessions.filter(s => s.status === 'active' || s.status === 'pending').length;

    if (isMinimized) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="fixed bottom-6 right-6 z-[250] bg-teal-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-4 cursor-pointer hover:bg-teal-500 transition-colors"
                onClick={() => setIsMinimized(false)}
            >
                <div className="relative">
                    <MessageSquare size={20} />
                    {activeChatsCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-teal-600" />
                    )}
                </div>
                <span className="font-bold text-sm tracking-wide">Live Chat</span>
                <button 
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    className="p-1 hover:bg-teal-700 rounded-full transition-colors opacity-80 hover:opacity-100"
                >
                    <X size={16} />
                </button>
            </motion.div>
        );
    }

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [selectedSession?.messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSessionId || !replyText.trim()) return;

        const newMessage: ChatMessage = {
            id: `msg-${Date.now()}`,
            sender: 'agent',
            text: replyText,
            timestamp: new Date().toISOString()
        };

        try {
            const sessionRef = doc(db, 'chat_sessions', selectedSessionId);
            await updateDoc(sessionRef, {
                messages: arrayUnion(newMessage),
                lastMessageTime: new Date().toISOString(),
                unreadByGuest: (selectedSession?.unreadByGuest || 0) + 1,
                status: 'active',
                assignedAgentId: currentUser.id,
                assignedAgentName: currentUser.name
            });
            setReplyText('');
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    const handleAcceptChat = async (sessionId: string) => {
        try {
            const sessionRef = doc(db, 'chat_sessions', sessionId);
            await updateDoc(sessionRef, {
                status: 'active',
                assignedAgentId: currentUser.id,
                assignedAgentName: currentUser.name
            });
            setSelectedSessionId(sessionId);
        } catch (error) {
            console.error("Error accepting chat:", error);
        }
    };

    const handleCloseChat = async (sessionId: string) => {
        try {
            const sessionRef = doc(db, 'chat_sessions', sessionId);
            await updateDoc(sessionRef, {
                status: 'closed'
            });
            if (selectedSessionId === sessionId) {
                setSelectedSessionId(null);
            }
        } catch (error) {
            console.error("Error closing chat:", error);
        }
    };

    const filteredSessions = sessions.filter(s => {
        const matchesSearch = s.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             (s.clientEmail && s.clientEmail.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesFilter = filter === 'all' || s.status === filter;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-6xl h-[85vh] flex overflow-hidden"
            >
                {/* Sidebar - Chat List */}
                <div className={`w-full md:w-80 border-r border-slate-800 flex flex-col ${selectedSessionId ? 'hidden md:flex' : 'flex'}`}>
                    <div className="p-6 border-b border-slate-800 bg-slate-900/50">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-teal-500/10 rounded-xl">
                                    <MessageSquare className="w-6 h-6 text-teal-500" />
                                </div>
                                <h2 className="text-xl font-black text-white tracking-tight uppercase">Live Chat</h2>
                            </div>
                            <div className="flex items-center space-x-1">
                                <button onClick={() => setIsMinimized(true)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors" title="Minimize">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                                </button>
                                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors" title="Close">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input 
                                type="text"
                                placeholder="Search chats..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                            />
                        </div>

                        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-hide">
                            {(['all', 'pending', 'active', 'closed'] as const).map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                                        filter === f 
                                            ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/20' 
                                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                    }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                        {filteredSessions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-600 space-y-3">
                                <MessageSquare className="w-12 h-12 opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-widest">No chats found</p>
                            </div>
                        ) : (
                            filteredSessions.map((session) => (
                                <button
                                    key={session.id}
                                    onClick={() => setSelectedSessionId(session.id)}
                                    className={`w-full p-4 rounded-2xl text-left transition-all border ${
                                        selectedSessionId === session.id
                                            ? 'bg-teal-500/10 border-teal-500/50 shadow-lg'
                                            : 'bg-slate-800/50 border-transparent hover:bg-slate-800'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="font-bold text-white text-sm truncate pr-2">{session.clientName}</span>
                                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                            {new Date(session.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 mb-2">
                                        <Globe className="w-3 h-3 text-slate-500" />
                                        <span className="text-[10px] text-slate-400 truncate">{session.siteOrigin}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-2">
                                            <div className={`w-2 h-2 rounded-full ${
                                                session.status === 'pending' ? 'bg-amber-500 animate-pulse' :
                                                session.status === 'active' ? 'bg-teal-500' : 'bg-slate-600'
                                            }`} />
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                                {session.status}
                                            </span>
                                        </div>
                                        {session.unreadByAdmin > 0 && (
                                            <span className="bg-teal-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                                {session.unreadByAdmin}
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Main Chat Area */}
                <div className={`flex-1 flex flex-col bg-slate-900/30 ${!selectedSessionId ? 'hidden md:flex' : 'flex'}`}>
                    {selectedSession ? (
                        <>
                            {/* Chat Header */}
                            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                                <div className="flex items-center space-x-4">
                                    <button 
                                        onClick={() => setSelectedSessionId(null)}
                                        className="md:hidden p-2 hover:bg-slate-800 rounded-full text-slate-400"
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                    <div className="w-12 h-12 bg-teal-500/20 rounded-2xl flex items-center justify-center">
                                        <User className="w-6 h-6 text-teal-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-white tracking-tight">{selectedSession.clientName}</h3>
                                        <div className="flex items-center space-x-3 text-xs text-slate-400">
                                            <span className="flex items-center space-x-1">
                                                <Globe className="w-3 h-3" />
                                                <span>{selectedSession.siteOrigin}</span>
                                            </span>
                                            {selectedSession.clientEmail && (
                                                <span className="flex items-center space-x-1">
                                                    <Shield className="w-3 h-3" />
                                                    <span>{selectedSession.clientEmail}</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                    {selectedSession.status === 'pending' && (
                                        <button 
                                            onClick={() => handleAcceptChat(selectedSession.id)}
                                            className="px-4 py-2 bg-teal-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-teal-600 transition-all shadow-lg shadow-teal-500/20"
                                        >
                                            Accept Chat
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => handleCloseChat(selectedSession.id)}
                                        className="p-2 hover:bg-red-500/10 text-slate-400 hover:text-red-500 rounded-xl transition-all"
                                        title="Close Chat"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Messages Area */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
                                {selectedSession.messages.map((msg, idx) => (
                                    <div key={msg.id} className={`flex ${msg.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] group`}>
                                            <div className={`px-4 py-3 rounded-2xl text-sm shadow-sm ${
                                                msg.sender === 'agent'
                                                    ? 'bg-teal-500 text-white rounded-tr-sm'
                                                    : 'bg-slate-800 text-slate-200 rounded-tl-sm border border-slate-700'
                                            }`}>
                                                {msg.text}
                                            </div>
                                            <div className={`mt-1 text-[10px] text-slate-500 flex items-center space-x-1 ${msg.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
                                                <Clock className="w-3 h-3" />
                                                <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <div className="p-6 border-t border-slate-800 bg-slate-900/50">
                                <form onSubmit={handleSendMessage} className="flex items-center space-x-4">
                                    <input 
                                        type="text"
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder={selectedSession.status === 'closed' ? "This chat is closed" : "Type your response..."}
                                        disabled={selectedSession.status === 'closed'}
                                        className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                    <button 
                                        type="submit"
                                        disabled={!replyText.trim() || selectedSession.status === 'closed'}
                                        className="p-4 bg-teal-500 text-white rounded-2xl hover:bg-teal-600 transition-all shadow-lg shadow-teal-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Send className="w-6 h-6" />
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-600 p-12 text-center">
                            <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6">
                                <MessageSquare className="w-12 h-12 opacity-20" />
                            </div>
                            <h3 className="text-xl font-black text-white mb-2 uppercase tracking-tight">Select a conversation</h3>
                            <p className="text-sm text-slate-500 max-w-xs">
                                Choose a chat from the sidebar to start managing live support requests.
                            </p>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};
