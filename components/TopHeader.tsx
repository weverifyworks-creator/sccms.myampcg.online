import React, { useState, useEffect, useRef } from 'react';
import { User, AppState, SearchResultItem } from '../types';
import GlobalSearch from './GlobalSearch';

interface TopHeaderProps {
  currentUser: User;
  unreadMailCount: number;
  notificationCount: number;
  activeView: string;
  currentSystemDate: string;
  supportStatus: 'available' | 'busy';
  onAction: (action: string, param?: any) => void;
  onLock: () => void;
  onLogout: () => void | Promise<void>;
  searchState: AppState;
  isSupervisor: boolean;
  onSearchResultClick: (type: SearchResultItem['type'], item: any) => void;
}

const TopHeader: React.FC<TopHeaderProps> = ({ 
    currentUser, 
    unreadMailCount, 
    notificationCount, 
    activeView,
    currentSystemDate,
    supportStatus,
    onAction, 
    onLock, 
    onLogout,
    searchState,
    isSupervisor,
    onSearchResultClick
}) => {
    // Draggable position state
    const [position, setPosition] = useState<{ x: number; y: number }>(() => {
        const savedX = typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 480) : 200;
        return { x: savedX, y: 16 };
    });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [isMinimized, setIsMinimized] = useState(false);
    const [isFloating, setIsFloating] = useState(true);

    // Keep floating window inside screen on resize
    useEffect(() => {
        const handleResize = () => {
            setPosition(prev => ({
                x: Math.min(prev.x, Math.max(10, window.innerWidth - 320)),
                y: Math.min(prev.y, Math.max(10, window.innerHeight - 80))
            }));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Dragging handlers
    const handleStartDrag = (e: React.MouseEvent | React.TouchEvent) => {
        if ((e.target as HTMLElement).closest('button, input, a, select, [role="button"]')) {
            return;
        }
        setIsDragging(true);
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        setDragStart({
            x: clientX - position.x,
            y: clientY - position.y
        });
    };

    useEffect(() => {
        const handleMove = (e: MouseEvent | TouchEvent) => {
            if (!isDragging) return;
            const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
            const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
            
            const newX = Math.max(10, Math.min(window.innerWidth - 200, clientX - dragStart.x));
            const newY = Math.max(10, Math.min(window.innerHeight - 60, clientY - dragStart.y));
            setPosition({ x: newX, y: newY });
        };

        const handleEnd = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMove);
            window.addEventListener('mouseup', handleEnd);
            window.addEventListener('touchmove', handleMove);
            window.addEventListener('touchend', handleEnd);
        }

        return () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleMove);
            window.removeEventListener('touchend', handleEnd);
        };
    }, [isDragging, dragStart]);

    return (
        <>
            {/* Top Compact Bar - Freeing Up Maximum Dashboard Space */}
            <header className="sticky top-0 z-[400] w-full bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-2 flex items-center justify-between shadow-md transition-all">
                {/* Compact Left Breadcrumbs */}
                <div className="flex items-center gap-3">
                    <div className="flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <h1 className="text-[11px] font-black text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="hidden sm:inline text-slate-400">Portal Terminal</span>
                                <span className="text-slate-600 hidden sm:inline">/</span>
                                <span className="text-indigo-400">{activeView}</span>
                            </h1>
                        </div>
                        <a 
                            href="mailto:helpdesk@myampcg.online" 
                            className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 font-bold leading-none pl-4 mt-0.5 transition-colors"
                        >
                            helpdesk@myampcg.online
                        </a>
                    </div>

                    <span className="text-slate-700 font-light text-xs">|</span>

                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                        <span className="hidden md:inline text-slate-500">Env Date:</span>
                        <span className="font-bold text-slate-200">{currentSystemDate}</span>
                    </div>
                </div>

                {/* Right Compact Actions & Floating Nav Toggle */}
                <div className="flex items-center gap-2">
                    {/* Homepage Button */}
                    <button 
                        onClick={() => onAction('toggleWebBrowser', { url: 'https://MyAMPCaps.com' })}
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-indigo-700/50"
                        title="Visit Homepage (MyAMPCaps.com)"
                    >
                        <span>🌐</span>
                        <span className="hidden sm:inline">MyAMPCaps.com</span>
                    </button>

                    {/* System Pulse Button */}
                    <button 
                        onClick={() => onAction('toggleChangelog')}
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-slate-700/60"
                        title="View System Updates"
                    >
                        <span>📡</span>
                        <span className="hidden sm:inline">System Pulse</span>
                    </button>

                    {/* Floating Navigation Module Trigger */}
                    <button
                        type="button"
                        onClick={() => setIsFloating(prev => !prev)}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all shadow-md active:scale-95 ${
                            isFloating 
                                ? 'bg-indigo-600 text-white hover:bg-indigo-500 ring-2 ring-indigo-400/30' 
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                        }`}
                        title={isFloating ? "Movable Module Active (Click to Dock)" : "Float Navigation Module"}
                    >
                        <span>🧭</span>
                        <span>{isFloating ? 'Floating Nav Active' : 'Float Nav Module'}</span>
                    </button>

                    {/* Quick Profile Pill */}
                    <button 
                        onClick={() => onAction('toggleProfileModal')}
                        className="flex items-center gap-2 pl-2 pr-1.5 py-1 bg-slate-900 hover:bg-slate-800 rounded-full border border-slate-800 text-xs text-slate-200 transition-all"
                    >
                        <span className="text-[10px] font-bold truncate max-w-[80px] hidden md:inline">{currentUser.name}</span>
                        {currentUser.profilePhoto ? (
                            <img src={currentUser.profilePhoto} alt="" className="w-5 h-5 rounded-full object-cover border border-slate-700" />
                        ) : (
                            <div className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[9px] flex items-center justify-center">
                                {currentUser.name.charAt(0)}
                            </div>
                        )}
                    </button>

                    {/* Quick Lock & Logout */}
                    <button 
                        onClick={onLock}
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Lock Portal Session"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                        </svg>
                    </button>

                    <button 
                        onClick={onLogout}
                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
                        title="Log Out"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l3 3m0 0-3 3m3-3H2.25" />
                        </svg>
                    </button>
                </div>
            </header>

            {/* FLOATING & MINIMIZEABLE OPAQUE NAVIGATION MODULE */}
            {isFloating && (
                <div 
                    style={{ 
                        position: 'fixed', 
                        left: `${position.x}px`, 
                        top: `${position.y}px`,
                        zIndex: 9990
                    }}
                    className={`transition-shadow duration-150 select-none ${
                        isDragging ? 'opacity-90 scale-[1.01] cursor-grabbing shadow-2xl' : 'opacity-100 shadow-2xl'
                    }`}
                >
                    {isMinimized ? (
                        /* Minimized Opaque Floating Capsule / Pill */
                        <div 
                            onMouseDown={handleStartDrag}
                            onTouchStart={handleStartDrag}
                            className="bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 rounded-full px-4 py-2.5 shadow-2xl flex items-center gap-3 border-t-2 border-t-indigo-500 cursor-grab active:cursor-grabbing hover:bg-slate-900 transition-all group"
                        >
                            <div className="flex items-center gap-2">
                                <span className="text-sm">🧭</span>
                                <span className="text-xs font-black uppercase tracking-wider text-indigo-300">Nav Hub</span>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            </div>

                            <div className="flex items-center gap-1 border-l border-slate-700 pl-2">
                                {/* Quick mail badge */}
                                {unreadMailCount > 0 && (
                                    <span className="px-1.5 py-0.5 bg-blue-600 text-white font-bold text-[9px] rounded-full">
                                        ✉️ {unreadMailCount}
                                    </span>
                                )}
                                {/* Quick notification badge */}
                                {notificationCount > 0 && (
                                    <span className="px-1.5 py-0.5 bg-rose-600 text-white font-bold text-[9px] rounded-full">
                                        🔔 {notificationCount}
                                    </span>
                                )}

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsMinimized(false);
                                    }}
                                    className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full transition-all text-xs font-bold shadow-md ml-1"
                                    title="Expand Navigation Module"
                                >
                                    ↗️
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Expanded Opaque Movable Navigation Module */
                        <div className="w-[380px] sm:w-[440px] bg-slate-900/95 backdrop-blur-xl text-slate-100 rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col border-t-4 border-t-indigo-500">
                            {/* Drag Handle Bar */}
                            <div 
                                onMouseDown={handleStartDrag}
                                onTouchStart={handleStartDrag}
                                className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between cursor-grab active:cursor-grabbing group select-none"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="flex flex-col gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                                        <div className="flex gap-1">
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                        </div>
                                        <div className="flex gap-1">
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                            <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                                        </div>
                                    </div>
                                    <span className="text-xs font-black text-white uppercase tracking-wider">
                                        🧭 Navigation & Command Module
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setIsMinimized(true)}
                                        className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg text-xs font-bold transition-colors"
                                        title="Minimize Module"
                                    >
                                        ➖
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsFloating(false)}
                                        className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg text-xs font-bold transition-colors"
                                        title="Dock Module to Header"
                                    >
                                        📌
                                    </button>
                                </div>
                            </div>

                            {/* Module Body Content */}
                            <div className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
                                {/* Global Search */}
                                <div className="w-full">
                                    <GlobalSearch state={searchState} isSupervisor={isSupervisor} onResultClick={onSearchResultClick} />
                                </div>

                                {/* Primary Quick Action Navigation Grid */}
                                <div className="grid grid-cols-4 gap-2">
                                    <button 
                                        onClick={() => onAction('toggleAgencyProof')}
                                        className="flex flex-col items-center justify-center p-2 bg-indigo-900/40 hover:bg-indigo-900/60 rounded-xl border border-indigo-500/50 text-indigo-300 hover:text-white transition-all active:scale-95 text-center group"
                                        title="Proof of Agency & SAM.gov/HUD.gov Certifications"
                                    >
                                        <span className="text-base mb-0.5">🛡️</span>
                                        <span className="text-[9px] font-bold leading-none">Agency Proof</span>
                                    </button>

                                    <button 
                                        onClick={() => onAction('toggleComposeEmail')}
                                        className="flex flex-col items-center justify-center p-2 bg-blue-600/20 hover:bg-blue-600/30 rounded-xl border border-blue-500/40 text-blue-300 transition-all active:scale-95 text-center"
                                        title="Compose Correspondence"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-blue-400 mb-0.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                        </svg>
                                        <span className="text-[9px] font-bold leading-none">New Email</span>
                                    </button>

                                    <button 
                                        onClick={() => onAction('toggleWebBrowser', { asModal: true })}
                                        className="flex flex-col items-center justify-center p-2 bg-slate-800/80 hover:bg-slate-800 rounded-xl border border-slate-700/60 text-slate-200 hover:text-white transition-all active:scale-95 text-center"
                                        title="Open Web Browser"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-emerald-400 mb-0.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-.856.12-1.683.342-2.466" />
                                        </svg>
                                        <span className="text-[9px] font-bold leading-none">Browser</span>
                                    </button>

                                    <button 
                                        onClick={() => onAction('toggleQuickLog')}
                                        className="flex flex-col items-center justify-center p-2 bg-slate-800/80 hover:bg-slate-800 rounded-xl border border-slate-700/60 text-slate-200 hover:text-white transition-all active:scale-95 text-center"
                                        title="Quick Log Entry"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-amber-400 mb-0.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                        </svg>
                                        <span className="text-[9px] font-bold leading-none">Quick Log</span>
                                    </button>
                                </div>

                                {/* Communication & Status Bar */}
                                <div className="flex items-center justify-between p-2.5 bg-slate-950/80 rounded-xl border border-slate-800">
                                    <div className="flex items-center gap-2">
                                        {/* Support Status */}
                                        <button 
                                            onClick={() => onAction('toggleSupportStatus')}
                                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider transition-all border ${
                                                supportStatus === 'available' 
                                                    ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300' 
                                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${supportStatus === 'available' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
                                            <span>{supportStatus === 'available' ? 'Available' : 'Busy'}</span>
                                        </button>

                                        {/* Motivation */}
                                        <button 
                                            onClick={() => onAction('toggleDailyMotivation')}
                                            className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                                            title="Daily Inspiration"
                                        >
                                            ✨
                                        </button>
                                    </div>

                                    {/* Mail & Notification Triggers */}
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={() => onAction('toggleEmailClient')}
                                            className="relative p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
                                            title="Open Mail Client"
                                        >
                                            <span>✉️ Mail</span>
                                            {unreadMailCount > 0 && (
                                                <span className="px-1.5 py-0.2 bg-blue-600 text-white text-[9px] font-black rounded-full">
                                                    {unreadMailCount}
                                                </span>
                                            )}
                                        </button>

                                        <button 
                                            onClick={() => onAction('toggleNotifications')}
                                            className="relative p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
                                            title="Open Notifications"
                                        >
                                            <span>🔔 Alerts</span>
                                            {notificationCount > 0 && (
                                                <span className="px-1.5 py-0.2 bg-rose-600 text-white text-[9px] font-black rounded-full">
                                                    {notificationCount}
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* User Info & Session Controls Footer */}
                                <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                                    <button 
                                        onClick={() => onAction('toggleProfileModal')}
                                        className="flex items-center gap-2.5 text-left hover:bg-slate-800/60 p-1.5 rounded-xl transition-colors"
                                    >
                                        {currentUser.profilePhoto ? (
                                            <img src={currentUser.profilePhoto} alt="" className="w-7 h-7 rounded-full object-cover border border-indigo-500/50" />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                                                {currentUser.name.charAt(0)}
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-xs font-bold text-white truncate max-w-[140px]">{currentUser.name}</p>
                                            <p className="text-[9px] font-mono text-indigo-400">ID: {currentUser.empId}</p>
                                        </div>
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                        <button 
                                            onClick={onLock}
                                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-[10px] font-bold transition-all"
                                            title="Lock Environment"
                                        >
                                            🔒 Lock
                                        </button>
                                        <button 
                                            onClick={onLogout}
                                            className="px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-xl text-[10px] font-bold transition-all"
                                            title="Log Out Session"
                                        >
                                            🚪 Exit
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </>
    );
};

export default TopHeader;