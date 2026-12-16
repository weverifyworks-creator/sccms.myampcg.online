import * as fs from 'fs';

let code = fs.readFileSync('components/LiveChatManagerNew.tsx', 'utf-8');

// 1. Add Maximize2 icon
code = code.replace("import { MessageSquare, X, Send, User, Globe, LayoutTemplate, Activity, Bot } from 'lucide-react';", 
                    "import { MessageSquare, X, Send, User, Globe, LayoutTemplate, Activity, Bot, Maximize2, CheckCircle2, FileText } from 'lucide-react';");

// Add Maximize state and Quick responses
const stateAdditions = `
  const [isMaximized, setIsMaximized] = useState(false);
  const quickResponses = [
    "Do you currently have an account with us? If so, may I have your account number or email address on file?",
    "Please allow me a moment to look into the details of your request...",
    "Is there anything else that I may assist you with today?",
    "Feel free to submit payment via our website or directly at payment.weverify.works"
  ];
  
  const endChat = () => {
    if (!selectedSessionId) return;
    // In a real app we'd call an API to mark it closed
    setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, status: 'closed' } : s));
    setSelectedSessionId(null);
  };
`;
code = code.replace("const [showSimulator, setShowSimulator] = useState(false);", "const [showSimulator, setShowSimulator] = useState(false);\n" + stateAdditions);

// 2. Add Maximize button in header
const maxBtn = `
                <button onClick={() => setIsMaximized(!isMaximized)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <Maximize2 className="w-5 h-5" />
                </button>
                <button onClick={onClose}`;
code = code.replace("<button onClick={onClose}", maxBtn);

// 3. Add Quick Responses and End Chat button to the Chat Input Area
const inputArea = `
              <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                <div className="flex flex-wrap gap-2 mb-3">
                  {quickResponses.map((qr, i) => (
                    <button 
                        key={i} 
                        onClick={() => setReplyText(qr)} 
                        className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-full transition-colors border border-slate-700"
                    >
                        {qr.substring(0, 30)}...
                    </button>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
                  <button type="button" onClick={endChat} className="p-3 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500/20 transition-all font-bold text-xs flex items-center gap-1" title="End Chat & Save Report">
                    <CheckCircle2 size={18} /> <span className="hidden sm:inline">End</span>
                  </button>
                  <input 
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your response..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <button 
                    type="submit"
                    disabled={!replyText.trim()}
                    className="p-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-lg disabled:opacity-50"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </div>
`;

code = code.replace(/<div className="p-6 border-t border-slate-800 bg-slate-900\/50">[\s\S]*?<\/form>\s*<\/div>/, inputArea);

// 4. Modify the wrapper to respect isMaximized
const wrapperOriginal = `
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
`;

const wrapperNew = `
  return (
    <div className={"fixed z-[60] flex justify-end " + (isMaximized ? "inset-y-4 right-4 w-[calc(100vw-320px)] pointer-events-none" : "inset-0 items-center justify-center p-4 bg-black/60 backdrop-blur-sm")}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className={"pointer-events-auto " + (isMaximized ? "w-full h-full" : "w-full max-w-6xl h-[85vh]")}
      >
        {content}
      </motion.div>
    </div>
  );
`;

code = code.replace(wrapperOriginal.trim(), wrapperNew.trim());

fs.writeFileSync('components/LiveChatManagerNew.tsx', code);
