import * as fs from 'fs';
let code = fs.readFileSync('App.tsx', 'utf-8');

const banner = `
            {hasUnreadChats && (
                <div className="bg-rose-600 text-white p-2 text-center font-black uppercase tracking-[0.3em] animate-pulse cursor-pointer shadow-lg z-50 relative" onClick={() => handleAction('toggleLiveChatManager')}>
                    ⚠️ INCOMING CHAT / PENDING RESPONSE - CLICK TO OPEN LIVE CHAT MANAGER ⚠️
                </div>
            )}
`;

code = code.replace("<div className=\"flex-1 flex flex-col h-screen overflow-hidden relative\">", "<div className=\"flex-1 flex flex-col h-screen overflow-hidden relative\">\n" + banner);

fs.writeFileSync('App.tsx', code);
