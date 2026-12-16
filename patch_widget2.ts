import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatWidget.tsx', 'utf-8');

// Add connection metadata inside the chat header
const metadataHtml = `
            <div className="flex-1">
              <h3 className="font-bold">Live Support</h3>
              <p className="text-xs text-indigo-100/70">Agent: Online</p>
            </div>
          </div>
          <div className="px-4 pb-3 flex justify-between text-[9px] text-indigo-200 border-t border-indigo-500/30 pt-2">
             <span>IP: 192.168.1.1</span>
             <span>Time: {new Date().toLocaleTimeString()}</span>
             <span>Duration: 00:00</span>
          </div>
`;
code = code.replace(/<div className="flex-1">\s*<h3 className="font-bold">Live Support<\/h3>\s*<p className="text-xs text-indigo-100\/70">Agent: Online<\/p>\s*<\/div>\s*<\/div>/, metadataHtml);

// Add typing indicator
const typingHtml = `
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center space-x-2">
                <img src="https://www.ampcgfoundation.org/img/ampcaplogo.png" alt="Agent" className="w-4 h-4 object-contain" />
                <div className="flex space-x-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
`;
code = code.replace("<div ref={messagesEndRef} />", typingHtml);

fs.writeFileSync('components/LiveChatWidget.tsx', code);
