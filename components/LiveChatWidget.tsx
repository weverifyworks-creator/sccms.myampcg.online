import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../context/DataContext';
import { MessageSquare, X, Send, User, ChevronDown, CheckCircle2, Bot } from 'lucide-react';

export const LiveChatWidget: React.FC<{isEmbedded?: boolean}> = ({ isEmbedded = false }) => {
  const { addHelpdeskTicket } = useData();
  const [isOpen, setIsOpen] = useState(isEmbedded);
  const [config, setConfig] = useState({ online: false, aiCopilot: true });
  const [session, setSession] = useState<{ id: string; name: string } | null>(null);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [issue, setIssue] = useState('');
  
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const playAlertSound = () => {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(e => console.error("Sound play blocked", e));
  };

  const [isFlashing, setIsFlashing] = useState(false);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    let interval: NodeJS.Timeout;
    
    if (lastMsg && lastMsg.sender === 'agent') {
        setIsFlashing(true);
        interval = setInterval(() => {
            playAlertSound();
            setIsFlashing(f => !f);
        }, 2000);
    } else {
        setIsFlashing(false);
    }
    
    return () => {
        if (interval) clearInterval(interval);
    };
  }, [messages]);

  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    fetch('/api/helpdesk/config')
      .then(res => res.json())
      .then(data => setConfig(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (session?.id) {
      const sse = new EventSource(`/api/helpdesk/chat-sse?sessionId=${session.id}`);
      sse.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'history') {
            setMessages(data.messages);
          } else if (data.type === 'message') {
            setMessages(prev => {
              if (prev.find(m => m.id === data.message.id)) return prev;
              return [...prev, data.message];
            });
            setIsTyping(false);
          }
        } catch (err) {}
      };
      sseRef.current = sse;
      return () => sse.close();
    }
  }, [session]);

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    if (!config.online && !config.aiCopilot) {
      addHelpdeskTicket({
        subject: `Offline Chat Inquiry: ${issue || 'General Inquiry'}`,
        priority: 'MEDIUM',
        category: 'Support',
        description: `Name: ${name}\nEmail: ${email}\n\n${issue}`,
        email: email,
        messages: [{
            id: Date.now().toString(),
            senderId: 'GUEST',
            senderName: name,
            body: issue,
            timestamp: new Date().toISOString()
        }]
      });
      alert("Ticket submitted successfully. We will get back to you soon.");
      setIsOpen(false);
      return;
    }

    try {
      const res = await fetch('/api/helpdesk/chat/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, contextInfo: issue })
      });
      const data = await res.json();
      if (data.sessionId) {
        setSession({ id: data.sessionId, name });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !session?.id) return;

    const text = inputText;
    setInputText('');
    setIsTyping(true);

    try {
      await fetch('/api/helpdesk/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.id,
          message: text,
          sender: 'user'
        })
      });
    } catch (err) {
      console.error(err);
      setIsTyping(false);
    }
  };

  return (
    <div className={isEmbedded ? "w-full h-full flex flex-col relative pointer-events-auto" : "fixed bottom-0 right-0 w-full h-full sm:w-[380px] sm:h-[600px] bg-transparent flex flex-col justify-end items-end p-4 pointer-events-none"}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`bg-white rounded-2xl overflow-hidden flex flex-col w-full pointer-events-auto border border-gray-100 ${isEmbedded ? "h-full" : "h-[520px] shadow-2xl mb-4"}`}
          >
            {/* Header */}
            <div className="bg-indigo-600 p-4 text-white flex justify-between items-center shrink-0 shadow-md z-10 relative">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                   <MessageSquare size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="font-bold tracking-tight">Customer Support</h3>
                  <div className="flex items-center space-x-1 text-xs text-indigo-200">
                    <span className={"w-2 h-2 rounded-full " + (config.online || config.aiCopilot ? 'bg-green-400' : 'bg-yellow-400')} />
                    <span>{config.online ? 'Online' : config.aiCopilot ? 'AI Copilot Active' : 'Offline'}</span>
                  </div>
                </div>
              </div>
              {!isEmbedded && (<button onClick={() => setIsOpen(false)} className="p-2 hover:bg-indigo-500 rounded-full transition-colors">
                <ChevronDown size={20} />
              </button>)}
            </div>

            {!session ? (
              <div className="flex-1 p-6 overflow-y-auto bg-gray-50 flex flex-col">
                <div className="mb-6 text-center">
                  <h4 className="text-lg font-bold text-gray-800 mb-2">Welcome!</h4>
                  <p className="text-sm text-gray-500">
                    {config.online || config.aiCopilot 
                      ? "Please fill out the form below to start chatting with us." 
                      : "We are currently offline. Please leave a message and we'll get back to you via email."}
                  </p>
                </div>
                <form onSubmit={handleStartChat} className="space-y-4 flex-1">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1 block">Name</label>
                    <input type="text" value={name} onChange={e=>setName(e.target.value)} required className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow outline-none text-sm" placeholder="John Doe" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1 block">Email</label>
                    <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow outline-none text-sm" placeholder="john@example.com" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1 block">How can we help?</label>
                    <textarea value={issue} onChange={e=>setIssue(e.target.value)} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow outline-none text-sm resize-none h-24" placeholder="Briefly describe your issue..." />
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-indigo-300 transition-all active:scale-[0.98]">
                      {config.online || config.aiCopilot ? "Start Chat" : "Submit Ticket"}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 flex flex-col">
                  {messages.map(msg => (
                    <motion.div 
                      key={msg.id} 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={"flex " + (msg.sender === 'user' ? 'justify-end' : 'justify-start')}
                    >
                      {msg.sender !== 'user' && (
                        <div className={"w-6 h-6 rounded-full flex items-center justify-center mr-2 shrink-0 mt-auto mb-1 " + (msg.isAi ? 'bg-purple-100 text-purple-600' : 'bg-indigo-100 text-indigo-600')}>
                          {msg.isAi ? <Bot size={14} /> : <User size={14} />}
                        </div>
                      )}
                      <div className={"max-w-[75%] px-4 py-2.5 rounded-2xl text-sm shadow-sm " + (msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm')}>
                        {msg.text}
                      </div>
                    </motion.div>
                  ))}
                  {isTyping && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start items-center space-x-2 text-gray-400 pl-8">
                       <span className="text-xs">Agent is typing</span>
                       <div className="flex space-x-1">
                          <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                          <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                          <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                       </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="p-3 bg-white border-t shrink-0">
                  <form onSubmit={handleSendMessage} className="flex items-center space-x-2 bg-gray-50 border rounded-full p-1 pl-4 focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-300 transition-all">
                    <input 
                      type="text" 
                      value={inputText}
                      onChange={e=>setInputText(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 bg-transparent border-none outline-none text-sm text-gray-800"
                    />
                    <button type="submit" disabled={!inputText.trim()} className="p-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                      <Send size={16} className="ml-0.5" />
                    </button>
                  </form>
                  <div className="text-center mt-2">
                     <span className="text-[9px] font-medium text-gray-400 uppercase tracking-widest flex items-center justify-center space-x-1">
                        <CheckCircle2 size={10} />
                        <span>Secured by WeVerify</span>
                     </span>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!isOpen && !isEmbedded && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-indigo-700 transition-colors pointer-events-auto relative"
        >
          <MessageSquare size={24} />
          {config.online && <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full shadow-sm" />}
        </motion.button>
      )}
    </div>
  );
};
