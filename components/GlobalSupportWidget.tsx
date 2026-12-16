import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Minus, Bell, Maximize2, Ticket, Lock } from 'lucide-react';
import Draggable from 'react-draggable';
import { useData } from '../context/DataContext';
import LiveChatManagerNew from './LiveChatManagerNew';
import HelpdeskAdmin from './HelpdeskAdmin';
import { LiveChatWidget } from './LiveChatWidget';
import Helpdesk from './Helpdesk';

export const GlobalSupportWidget: React.FC = () => {
  const { currentUser, state, updateHelpdeskTicket, addHelpdeskTicket } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'tickets'>('chat');
  const [size, setSize] = useState({ width: 450, height: 600 });
  const [hasNewAlert, setHasNewAlert] = useState(false);

  const prevTicketsRef = useRef(state?.helpdeskTickets?.length || 0);

  // Auto-open on login if admin
  useEffect(() => {
    if (currentUser && currentUser.role === 'admin') {
      setIsOpen(true);
      setIsMinimized(false);
    }
  }, [currentUser]);

  const widgetNodeRef = useRef<HTMLDivElement>(null);

  const playChatSound = () => {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(e => console.error("Chat sound play blocked", e));
  };

  useEffect(() => {
    if (!state) return;
    
    let unreadChats = 0;
    state.chatSessions?.forEach(s => {
      if (s.unreadByAdmin > 0) unreadChats += s.unreadByAdmin;
    });

    const currentTickets = state.helpdeskTickets?.length || 0;
    let newTickets = 0;
    if (currentTickets > prevTicketsRef.current) {
      newTickets = currentTickets - prevTicketsRef.current;
    }
    prevTicketsRef.current = currentTickets;

    if (unreadChats > 0 || newTickets > 0) {
      setHasNewAlert(true);
      if (!isOpen || isMinimized) {
        playChatSound();
      }
    } else {
      setHasNewAlert(false);
    }
  }, [state?.chatSessions, state?.helpdeskTickets, isOpen, isMinimized]);

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-[9999]">
        <motion.button 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no')}
          className="bg-slate-900 text-white p-4 rounded-full shadow-2xl hover:bg-slate-800 transition-colors relative"
        >
          <MessageSquare className="w-6 h-6" />
          {hasNewAlert && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full border-2 border-white animate-bounce" />
          )}
        </motion.button>
      </div>
    );
  }

  const isAdmin = currentUser?.role === 'admin';
  const userTickets = isAdmin 
    ? state?.helpdeskTickets || [] 
    : (state?.helpdeskTickets || []).filter(t => t.userId === currentUser?.id);

  return (
    <Draggable handle=".drag-handle" bounds="body" nodeRef={widgetNodeRef}>
      <div 
        ref={widgetNodeRef}
        className="fixed bottom-24 right-6 z-[9999] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200"
        style={{ width: size.width, height: isMinimized ? 60 : size.height, resize: isMinimized ? 'none' : 'both', minWidth: 400, minHeight: isMinimized ? 60 : 400 }}
      >
        <div className="drag-handle bg-slate-900 p-4 flex items-center justify-between cursor-move text-white select-none">
          <div className="flex items-center space-x-2 font-bold">
            {isAdmin ? (
              <Bell className={`w-5 h-5 ${hasNewAlert ? 'text-yellow-400 animate-pulse' : 'text-white'}`} />
            ) : (
              <MessageSquare className="w-5 h-5" />
            )}
            <span>Multi Organizational Support Helpdesk</span>
          </div>
          <div className="flex items-center space-x-3">
            <button onClick={() => setIsMinimized(!isMinimized)} className="hover:text-slate-300">
              {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
            </button>
            <button onClick={() => setIsOpen(false)} className="hover:text-red-400">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {!isMinimized && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex border-b border-slate-200 bg-slate-50">
              <button 
                onClick={() => setActiveTab('chat')} 
                className={`flex-1 py-3 text-sm font-bold transition-colors flex items-center justify-center gap-2 ${activeTab === 'chat' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <MessageSquare className="w-4 h-4" /> Live Support
              </button>
              <button 
                onClick={() => setActiveTab('tickets')} 
                className={`flex-1 py-3 text-sm font-bold transition-colors flex items-center justify-center gap-2 ${activeTab === 'tickets' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <Ticket className="w-4 h-4" /> Helpdesk Tickets
              </button>
            </div>
            
            <div className="flex-1 overflow-hidden relative">
              {activeTab === 'chat' && (
                <div className="absolute inset-0">
                  {isAdmin ? <LiveChatManagerNew onClose={() => setIsOpen(false)} isEmbedded={true} /> : <LiveChatWidget isEmbedded={true} />}
                </div>
              )}
              {activeTab === 'tickets' && (
                <div className="absolute inset-0 overflow-y-auto">
                  {isAdmin ? (
                    <HelpdeskAdmin 
                       tickets={state?.helpdeskTickets || []} 
                       users={state?.users || []}
                       onUpdateTicket={(id, up, msg) => updateHelpdeskTicket(id, up, up.status)} 
                       onClose={() => {}} 
                    />
                  ) : currentUser ? (
                    <Helpdesk 
                      currentUser={currentUser}
                      tickets={userTickets}
                      onAddTicket={addHelpdeskTicket}
                      onUpdateTicket={(id, msg) => updateHelpdeskTicket(id, { updates: [...(state?.helpdeskTickets?.find(t => t.id === id)?.updates || []), { timestamp: new Date().toISOString(), author: currentUser?.name || 'User', message: msg }] })}
                      onClose={() => {}}
                    />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-500">
                      <Lock className="w-16 h-16 mb-4 text-slate-300" />
                      <h3 className="text-xl font-bold text-slate-800 mb-2">Login Required</h3>
                      <p className="text-sm">Please log in or create an account to view and manage your helpdesk tickets.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Draggable>
  );
};
