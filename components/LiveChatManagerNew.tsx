import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { MessageSquare, X, Send, User, Globe, AlertCircle, Bot, Power, Activity, LayoutTemplate, Store, BookOpen, HeartHandshake } from 'lucide-react';

interface LiveChatManagerNewProps {
  isEmbedded?: boolean;
  onClose: () => void;
}

const LiveChatManagerNew: React.FC<LiveChatManagerNewProps> = ({ onClose, isEmbedded }) => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [config, setConfig] = useState({ online: false, aiCopilot: true });
  
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulatorMode, setSimulatorMode] = useState<'ngo' | 'ecommerce' | 'saas'>('ngo');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    fetch('/api/helpdesk/config')
      .then(res => res.json())
      .then(data => setConfig(data))
      .catch(console.error);

    const sse = new EventSource('/api/helpdesk/admin-sse');
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'initial_state') {
          setSessions(data.sessions);
          setConfig({ online: data.online, aiCopilot: data.aiCopilot });
        } else if (data.type === 'new_chat') {
          setSessions(prev => [data.session, ...prev]);
        } else if (data.type === 'chat_message') {
          setSessions(prev => prev.map(s => {
            if (s.id === data.sessionId) {
              const msgs = [...s.messages, data.message];
              return { ...s, messages: msgs };
            }
            return s;
          }));
        } else if (data.type === 'config_update') {
          setConfig({ online: data.online, aiCopilot: data.aiCopilot });
        }
      } catch (err) {}
    };
    sseRef.current = sse;
    return () => sse.close();
  }, []);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedSession?.messages]);

  const toggleConfig = async (key: 'online' | 'aiCopilot') => {
    const newConfig = { ...config, [key]: !config[key] };
    setConfig(newConfig);
    try {
      await fetch('/api/helpdesk/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig)
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId || !replyText.trim()) return;

    const text = replyText;
    setReplyText('');

    try {
      await fetch('/api/helpdesk/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          message: text,
          sender: 'agent' // Assuming the human agent sends it
        })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const content = (
    <div className={isEmbedded ? "w-full h-full flex overflow-hidden bg-slate-900 text-slate-200" : "bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full h-full flex overflow-hidden"}>
        {/* Sidebar - Chat List & Config */}
        <div className="w-full md:w-80 border-r border-slate-800 flex flex-col">
          <div className="p-6 border-b border-slate-800 bg-slate-900/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-500/10 rounded-xl">
                  <MessageSquare className="w-6 h-6 text-indigo-500" />
                </div>
                <h2 className="text-xl font-black text-white tracking-tight uppercase">Helpdesk</h2>
              </div>
              <div className="flex space-x-2">
                <button onClick={() => setShowSimulator(true)} className="p-2 bg-slate-800 rounded-full text-indigo-400 hover:text-indigo-300 hover:bg-slate-700 transition-colors" title="Get Embed Code">
                  <LayoutTemplate className="w-5 h-5" />
                </button>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Config Toggles */}
            <div className="space-y-3 mb-4">
              <button onClick={() => toggleConfig('online')} className={"w-full flex items-center justify-between p-3 rounded-xl border " + (config.online ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-slate-800 border-slate-700 text-slate-400')}>
                <div className="flex items-center space-x-2">
                  <Activity size={18} />
                  <span className="text-sm font-bold tracking-wide">Live Support</span>
                </div>
                <div className={"w-8 h-4 rounded-full p-0.5 transition-colors " + (config.online ? 'bg-green-500' : 'bg-slate-600')}>
                   <div className={"w-3 h-3 bg-white rounded-full transition-transform " + (config.online ? 'translate-x-4' : 'translate-x-0')} />
                </div>
              </button>
              
              <button onClick={() => toggleConfig('aiCopilot')} className={"w-full flex items-center justify-between p-3 rounded-xl border " + (config.aiCopilot ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-slate-800 border-slate-700 text-slate-400')}>
                <div className="flex items-center space-x-2">
                  <Bot size={18} />
                  <span className="text-sm font-bold tracking-wide">AI Auto-Responder</span>
                </div>
                <div className={"w-8 h-4 rounded-full p-0.5 transition-colors " + (config.aiCopilot ? 'bg-purple-500' : 'bg-slate-600')}>
                   <div className={"w-3 h-3 bg-white rounded-full transition-transform " + (config.aiCopilot ? 'translate-x-4' : 'translate-x-0')} />
                </div>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {sessions.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-600 space-y-3">
                 <AlertCircle className="w-12 h-12 opacity-20" />
                 <p className="text-xs font-bold uppercase tracking-widest">No active chats</p>
               </div>
            ) : (
               sessions.map((session) => (
                 <button
                   key={session.id}
                   onClick={() => setSelectedSessionId(session.id)}
                   className={"w-full p-4 rounded-2xl text-left transition-all border " + (
                     selectedSessionId === session.id
                       ? 'bg-indigo-500/10 border-indigo-500/50 shadow-lg'
                       : 'bg-slate-800/50 border-transparent hover:bg-slate-800'
                   )}
                 >
                   <div className="flex justify-between items-start mb-1">
                     <span className="font-bold text-white text-sm truncate pr-2">{session.name}</span>
                   </div>
                   <div className="flex items-center space-x-2 mb-2">
                     <Globe className="w-3 h-3 text-slate-500" />
                     <span className="text-[10px] text-slate-400 truncate">{session.email}</span>
                   </div>
                   <div className="text-[10px] text-slate-500 truncate">{session.contextInfo}</div>
                 </button>
               ))
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-slate-900/30">
          {selectedSession ? (
            <>
              {/* Chat Header */}
              <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center">
                    <User className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">{selectedSession.name}</h3>
                    <div className="flex items-center space-x-3 text-xs text-slate-400">
                      <span className="flex items-center space-x-1">
                        <Globe className="w-3 h-3" />
                        <span>{selectedSession.email}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {selectedSession.messages.map((msg: any) => (
                  <div key={msg.id} className={"flex " + (msg.sender !== 'user' ? 'justify-end' : 'justify-start')}>
                    <div className="max-w-[70%] group">
                      <div className={"px-4 py-3 rounded-2xl text-sm shadow-sm " + (
                        msg.sender !== 'user'
                          ? msg.isAi ? 'bg-purple-600 text-white rounded-tr-sm' : 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-slate-800 text-slate-200 rounded-tl-sm border border-slate-700'
                      )}>
                        {msg.isAi && <Bot size={14} className="inline mr-2 opacity-50" />}
                        {msg.text}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-6 border-t border-slate-800 bg-slate-900/50">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-4">
                  <input 
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your response..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <button 
                    type="submit"
                    disabled={!replyText.trim()}
                    className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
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

        {showSimulator && (
          <div className="absolute inset-0 bg-slate-900/90 z-50 flex flex-col p-6 backdrop-blur-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center space-x-3">
                 <LayoutTemplate className="w-8 h-8 text-indigo-500" />
                 <span>Embed Integration Code</span>
              </h2>
              <button onClick={() => setShowSimulator(false)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-full text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-700 p-8 overflow-y-auto space-y-8 max-w-4xl mx-auto w-full mt-10">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">Direct HTML Link</h3>
                <p className="text-slate-400 mb-4">Add this simple link to any website to direct users to the standalone support chat.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<a href="#" onclick="window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no'); return false;" style="display:inline-block; padding:10px 20px; background:#4f46e5; color:white; text-decoration:none; border-radius:8px; font-weight:bold;">Live Support Chat</a>`}
                  </code>
                </div>
              </div>

                            <div>
                <h3 className="text-xl font-bold text-white mb-2">Floating Widget Embed</h3>
                <p className="text-slate-400 mb-4">Paste this code right before the closing &lt;/body&gt; tag on any HTML page to embed the floating chat widget.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group mb-4">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<iframe src="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true" style="position:fixed; bottom:20px; right:20px; width:380px; height:600px; border:none; z-index:999999; border-radius:1rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);"></iframe>`}
                  </code>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Direct Link</h3>
                <p className="text-slate-400 mb-4">Use this link to open the support helpdesk directly in a new tab.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<a href="#" onclick="window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no'); return false;">Live Support Chat</a>`}
                  </code>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );

  if (isEmbedded) return content;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-6xl h-[85vh]"
      >
        {content}
      </motion.div>
    </div>
  );
};

export default LiveChatManagerNew;
