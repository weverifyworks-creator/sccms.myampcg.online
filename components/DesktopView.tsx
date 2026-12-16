
import React, { useState, useEffect, useRef } from 'react';
import { 
  Monitor, Layout, FileText, Settings, HelpCircle, 
  Mail, Phone, Calendar, Clock, Calculator, 
  Shield, DollarSign, Users, BarChart, HardDrive,
  Briefcase, GraduationCap, Radio, Image as ImageIcon,
  Wand2, Search, Bell, Lock, User as UserIcon, Globe
} from 'lucide-react';
import { LinkCard, User } from '../types';

interface DesktopViewProps {
  cards: LinkCard[];
  onAction: (action: string, param?: any) => void;
  onNavSelect: (view: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  onLock: () => void;
  supportStatus: 'available' | 'busy';
  notificationCount: number;
}

const DesktopView: React.FC<DesktopViewProps> = ({ 
  cards, onAction, onNavSelect, currentUser, onLogout, onLock, supportStatus, notificationCount 
}) => {
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const closeContextMenu = () => setContextMenu(null);

  useEffect(() => {
    window.addEventListener('click', closeContextMenu);
    return () => window.removeEventListener('click', closeContextMenu);
  }, []);

  const getIconForCard = (name: string) => {
    switch (name) {
      case 'Productivity & Financials': return <DollarSign className="w-10 h-10 text-emerald-400" />;
      case 'Agent Functions / HR': return <Users className="w-10 h-10 text-blue-400" />;
      case 'Compliance & Audits': return <Shield className="w-10 h-10 text-amber-400" />;
      case 'Tools & Utilities': return <Briefcase className="w-10 h-10 text-indigo-400" />;
      case 'Correspondence & Support': return <Mail className="w-10 h-10 text-purple-400" />;
      case 'Reports & Archive': return <BarChart className="w-10 h-10 text-rose-400" />;
      case 'System Management': return <Settings className="w-10 h-10 text-slate-400" />;
      case 'AMP LIHTC Compliance': return <Layout className="w-10 h-10 text-cyan-400" />;
      case 'Web Browser': return <Globe className="w-10 h-10 text-blue-400" />;
      default: return <Monitor className="w-10 h-10 text-white" />;
    }
  };

  return (
    <div 
      className="relative w-full h-full bg-slate-900 overflow-hidden select-none"
      onContextMenu={handleContextMenu}
      style={{
        backgroundImage: 'url("https://picsum.photos/seed/desktop/1920/1080?blur=2")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Desktop Icons */}
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-8 auto-rows-max">
        {cards.map((card) => (
          <div 
            key={card.name}
            className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-white/10 transition-all cursor-pointer group"
            onClick={() => onNavSelect(card.name)}
          >
            <div className="mb-2 p-3 bg-slate-800/50 rounded-2xl group-hover:scale-110 transition-transform shadow-lg backdrop-blur-sm border border-white/10">
              {getIconForCard(card.name)}
            </div>
            <span className="text-white text-xs font-bold text-center drop-shadow-md px-2 py-1 rounded bg-black/20 backdrop-blur-[2px]">
              {card.name}
            </span>
          </div>
        ))}

        {/* Static Icons */}
        <div 
          className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-white/10 transition-all cursor-pointer group"
          onClick={() => onAction('toggleAiAssistant')}
        >
          <div className="mb-2 p-3 bg-indigo-600/50 rounded-2xl group-hover:scale-110 transition-transform shadow-lg backdrop-blur-sm border border-white/10">
            <Wand2 className="w-10 h-10 text-indigo-200" />
          </div>
          <span className="text-white text-xs font-bold text-center drop-shadow-md px-2 py-1 rounded bg-black/20 backdrop-blur-[2px]">
            AI Assistant
          </span>
        </div>

        <div 
          className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-white/10 transition-all cursor-pointer group"
          onClick={() => onAction('toggleFileManager')}
        >
          <div className="mb-2 p-3 bg-slate-800/50 rounded-2xl group-hover:scale-110 transition-transform shadow-lg backdrop-blur-sm border border-white/10">
            <HardDrive className="w-10 h-10 text-slate-200" />
          </div>
          <span className="text-white text-xs font-bold text-center drop-shadow-md px-2 py-1 rounded bg-black/20 backdrop-blur-[2px]">
            File Manager
          </span>
        </div>

        <div 
          className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-white/10 transition-all cursor-pointer group"
          onClick={() => onAction('toggleWeVerify')}
        >
          <div className="mb-2 p-3 bg-cyan-600/50 rounded-2xl group-hover:scale-110 transition-transform shadow-lg backdrop-blur-sm border border-white/10 flex items-center justify-center w-16 h-16">
            <img 
              src="https://ais-pre-ufef2uotcl2aolhu3noeps-412339170317.us-east1.run.app/favicon.ico" 
              alt="WeVerify Logo" 
              className="w-10 h-10 object-contain drop-shadow-md"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
              }}
            />
            <Search className="w-10 h-10 text-cyan-200 hidden" />
          </div>
          <span className="text-white text-xs font-bold text-center drop-shadow-md px-2 py-1 rounded bg-black/20 backdrop-blur-[2px]">
            WeVerify
          </span>
        </div>

        <div 
          className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-white/10 transition-all cursor-pointer group"
          onClick={() => onAction('toggleVirtualInterview')}
        >
          <div className="mb-2 p-3 bg-emerald-600/50 rounded-2xl group-hover:scale-110 transition-transform shadow-lg backdrop-blur-sm border border-white/10">
            <Users className="w-10 h-10 text-emerald-200" />
          </div>
          <span className="text-white text-xs font-bold text-center drop-shadow-md px-2 py-1 rounded bg-black/20 backdrop-blur-[2px]">
            Virtual Interview
          </span>
        </div>
      </div>

      {/* Taskbar */}
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-slate-900/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-2">
          <button 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
            onClick={() => onNavSelect('Dashboard')}
          >
            <Layout className="w-6 h-6" />
          </button>
          <div className="h-6 w-[1px] bg-white/20 mx-2" />
          
          {/* Support Status Indicator */}
          <button 
            onClick={() => onAction('toggleSupportStatus')}
            className={`flex items-center gap-2 px-2 py-1 rounded-md transition-all active:scale-95 ${
              supportStatus === 'available' 
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                : 'bg-white/10 text-white/60 border border-white/10'
            }`}
            title={supportStatus === 'available' ? 'Online: Accepting Calls/Chats' : 'Busy: Not Online'}
          >
            <div className={`w-1.5 h-1.5 rounded-full ${supportStatus === 'available' ? 'bg-emerald-400 animate-pulse' : 'bg-white/40'}`}></div>
            <span className="text-[8px] font-bold uppercase tracking-widest">
              {supportStatus === 'available' ? 'Available' : 'Busy'}
            </span>
          </button>

          <button 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white relative"
            onClick={() => onAction('toggleNotifications')}
          >
            <Bell className="w-5 h-5" />
            {notificationCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-[10px] font-bold flex items-center justify-center rounded-full">
                {notificationCount}
              </span>
            )}
          </button>
          <button 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
            onClick={() => onAction('toggleAiAssistant')}
          >
            <Wand2 className="w-5 h-5" />
          </button>
          <button 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white"
            onClick={() => onAction('toggleWebBrowser', { asModal: true })}
          >
            <Globe className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end text-white leading-none">
            <span className="text-sm font-bold">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="text-[10px] opacity-70">
              {currentTime.toLocaleDateString()}
            </span>
          </div>
          <div className="h-6 w-[1px] bg-white/20" />
          <button 
            className="flex items-center gap-2 p-1 pl-2 pr-3 hover:bg-white/10 rounded-full transition-colors border border-white/5"
            onClick={() => onAction('toggleProfile')}
          >
            <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-[10px] font-bold text-white uppercase">
              {currentUser?.name.charAt(0)}
            </div>
            <span className="text-xs font-medium text-white hidden sm:inline">{currentUser?.name}</span>
          </button>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div 
          className="fixed bg-slate-800/95 backdrop-blur-xl border border-white/10 rounded-lg shadow-2xl py-1 w-48 z-[1000]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-indigo-600 flex items-center gap-3"
            onClick={() => { onNavSelect('Dashboard'); closeContextMenu(); }}
          >
            <Layout className="w-4 h-4" /> Dashboard
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-indigo-600 flex items-center gap-3"
            onClick={() => { onAction('toggleAiAssistant'); closeContextMenu(); }}
          >
            <Wand2 className="w-4 h-4" /> AI Assistant
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-indigo-600 flex items-center gap-3"
            onClick={() => { onAction('toggleFileManager'); closeContextMenu(); }}
          >
            <HardDrive className="w-4 h-4" /> File Manager
          </button>
          <div className="h-[1px] bg-white/10 my-1" />
          <button 
            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-indigo-600 flex items-center gap-3"
            onClick={() => { onAction('toggleProfile'); closeContextMenu(); }}
          >
            <UserIcon className="w-4 h-4" /> Profile
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-sm text-white hover:bg-indigo-600 flex items-center gap-3"
            onClick={() => { onLock(); closeContextMenu(); }}
          >
            <Lock className="w-4 h-4" /> Lock System
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-sm text-rose-400 hover:bg-rose-600 hover:text-white flex items-center gap-3"
            onClick={() => { onLogout(); closeContextMenu(); }}
          >
            <HelpCircle className="w-4 h-4" /> Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default DesktopView;
