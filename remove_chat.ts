import fs from 'fs';

let code = fs.readFileSync('src/weverify/pages/AdminDashboard.tsx', 'utf-8');

// Remove state variables
code = code.replace(/const \[chatSessions, setChatSessions\].*;\n/, '');
code = code.replace(/const \[showChatRequestsModal, setShowChatRequestsModal\].*;\n/, '');
code = code.replace(/const \[selectedChatSession, setSelectedChatSession\].*;\n/, '');
code = code.replace(/const \[internalMessages, setInternalMessages\].*;\n/, '');
code = code.replace(/const \[activeChatTab, setActiveChatTab\].*;\n/, '');

// The block containing onSnapshot for chat_sessions and internalMessages is around lines 1811-1909
// Let's use a regex that matches from `const unsubscribeChat = onSnapshot(collection(db, 'chat_sessions'`
// up to `};` before `}, [navigate, adminEmail]);`
const block1Regex = /const unsubscribeChat = onSnapshot\(collection\(db, 'chat_sessions'\)[\s\S]*?const unsubscribeInternalMessages = onSnapshot\(collection\(db, 'internalMessages'\)[\s\S]*?window\.addEventListener\('new_chat_request', handleNewChatRequest\);/g;
code = code.replace(block1Regex, '');

// Then in the cleanup function:
// unsubscribeChat();
// unsubscribeInternalMessages();
// window.removeEventListener('new_chat_request', handleNewChatRequest);
code = code.replace(/unsubscribeChat\(\);\n/, '');
code = code.replace(/unsubscribeInternalMessages\(\);\n/, '');
code = code.replace(/window\.removeEventListener\('new_chat_request', handleNewChatRequest\);\n/, '');

// Then remove handleReplyChat
const handleReplyRegex = /const handleReplyChat = async \(sessionId: string, replyMessage: string\) => \{[\s\S]*?\}\n  \};\n\n/g;
code = code.replace(handleReplyRegex, '');

// Then remove the floating button and modal
const modalRegex = /\{\/\* Chat Manager Floating Button \*\/\}[\s\S]*?\{\/\* Disclaimer Modal \*\/\}/g;
code = code.replace(modalRegex, '{/* Disclaimer Modal */}');

// Then remove the Top Alert (lines 3788-3804 approx)
// Look for {chatSessions.filter(s => s.status === 'active' && s.unreadByAdmin > 0).length > 0 && (
const topAlertRegex = /\{chatSessions\.filter\(s => s\.status === 'active' && s\.unreadByAdmin > 0\)\.length > 0 && \([\s\S]*?\}\)/g;
code = code.replace(topAlertRegex, '');

// Then remove the 'Active Live Chats' section (lines 5171-5246 approx)
const activeChatsSectionRegex = /\{chatSessions\.length > 0 && \(\s*<div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">[\s\S]*?\}\)/g;
code = code.replace(activeChatsSectionRegex, '');

fs.writeFileSync('src/weverify/pages/AdminDashboard.tsx', code);
console.log('Done');
