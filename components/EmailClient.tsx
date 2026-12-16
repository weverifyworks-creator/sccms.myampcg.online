import React, { useState, useMemo, useEffect } from 'react';
import { Email, Invoice } from '../types';
const headerLogo = '/header_logo.png';

const foundationLogo = '/ampcgfoundationlogo.png';

interface EmailClientProps {
  onClose: () => void;
  onMinimize: () => void;
  onCompose: () => void;
  onReply: (email: Email) => void;
  onCreateWorkflow: (email: Email) => void;
  inboxEmails: Email[];
  systemEmails?: Email[];
  sentEmails: Email[];
  trashEmails: Email[];
  onEmailsChange: (action: 'read' | 'delete' | 'unread', emailId: string, sourceFolder: 'inbox' | 'sent' | 'system') => void;
  onRefreshEmails: (force?: boolean) => void;
  onArchiveEmails: () => void;
  syncError?: string | null;
}

type FolderType = 'Inbox' | 'System Updates' | 'Sent' | 'Trash';

const FolderButton: React.FC<{ name: FolderType; icon: string; count: number; isActive: boolean; onClick: () => void; }> = ({ name, icon, count, isActive, onClick }) => (
    <button onClick={onClick} className={`w-full flex items-center justify-between p-3 rounded-lg text-left text-sm transition-colors ${isActive ? 'bg-blue-600 text-white font-bold' : 'text-gray-700 hover:bg-gray-200'}`}>
        <div className="flex items-center gap-3">
            <span>{icon}</span>
            <span>{name}</span>
        </div>
        {count > 0 && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isActive ? 'bg-white text-blue-600' : 'bg-gray-200 text-gray-700'}`}>{count}</span>}
    </button>
);

const EmailClient: React.FC<EmailClientProps> = ({ 
  onClose,
  onMinimize,
  onCompose, 
  onReply, 
  onCreateWorkflow,
  inboxEmails,
  systemEmails = [],
  sentEmails,
  trashEmails,
  onEmailsChange,
  onRefreshEmails,
  onArchiveEmails,
  syncError,
}) => {
  const [activeFolder, setActiveFolder] = useState<FolderType>('Inbox');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [lastAutoRefresh, setLastAutoRefresh] = useState<Date>(new Date());
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; email: Email; } | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMessageEnlarged, setIsMessageEnlarged] = useState(false);
  const [readerFontSize, setReaderFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');

  useEffect(() => {
    if (!autoRefreshEnabled || !isOnline) return;
    const interval = setInterval(() => {
      onRefreshEmails(false);
      setLastAutoRefresh(new Date());
    }, 15000); // Auto refresh every 15 seconds
    return () => clearInterval(interval);
  }, [autoRefreshEnabled, isOnline, onRefreshEmails]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const emails = useMemo(() => {
    let emailList: Email[] = [];
    if (activeFolder === 'Inbox') emailList = inboxEmails;
    else if (activeFolder === 'System Updates') emailList = systemEmails;
    else if (activeFolder === 'Sent') emailList = sentEmails;
    else if (activeFolder === 'Trash') emailList = trashEmails;
    
    return [...emailList].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activeFolder, inboxEmails, systemEmails, sentEmails, trashEmails]);
  
  const unreadCount = useMemo(() => inboxEmails.filter(e => !e.read).length, [inboxEmails]);
  const systemUnreadCount = useMemo(() => systemEmails.filter(e => !e.read).length, [systemEmails]);
  const hasReadEmails = useMemo(() => inboxEmails.some(e => e.read) || systemEmails.some(e => e.read), [inboxEmails, systemEmails]);
  const selectedEmail = useMemo(() => emails.find(e => e.id === selectedEmailId), [selectedEmailId, emails]);
  
  useEffect(() => {
    if (emails.length > 0 && !emails.some(e => e.id === selectedEmailId)) {
      setSelectedEmailId(emails[0].id);
    } else if (emails.length === 0) {
      setSelectedEmailId(null);
    }
  }, [emails, selectedEmailId]);

  useEffect(() => {
    if (selectedEmail && (activeFolder === 'Inbox' || activeFolder === 'System Updates') && !selectedEmail.read) {
      onEmailsChange('read', selectedEmail.id, activeFolder === 'System Updates' ? 'system' : 'inbox');
    }
  }, [selectedEmail?.id, selectedEmail?.read, activeFolder, onEmailsChange]);

  const handleDeleteEmail = () => {
    if (!selectedEmail) return;
    const sourceFolder = activeFolder === 'Inbox' ? 'inbox' : activeFolder === 'System Updates' ? 'system' : activeFolder === 'Sent' ? 'sent' : null;
    if (sourceFolder) {
      onEmailsChange('delete', selectedEmail.id, sourceFolder);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefreshEmails(true);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const handleContextMenu = (e: React.MouseEvent, email: Email) => {
    e.preventDefault();
    setContextMenu({ x: e.pageX, y: e.pageY, email });
  };

  const handleMenuAction = (action: 'reply' | 'delete' | 'mark_unread') => {
    if (!contextMenu) return;
    const { email } = contextMenu;
    
    switch(action) {
        case 'reply':
            onReply(email);
            break;
        case 'delete': {
            const sourceFolder = activeFolder === 'Inbox' ? 'inbox' : activeFolder === 'System Updates' ? 'system' : activeFolder === 'Sent' ? 'sent' : null;
            if (sourceFolder) {
                onEmailsChange('delete', email.id, sourceFolder);
            }
            break;
        }
        case 'mark_unread':
            if (activeFolder === 'Inbox' || activeFolder === 'System Updates') {
                onEmailsChange('unread', email.id, activeFolder === 'System Updates' ? 'system' : 'inbox');
            }
            break;
    }
    setContextMenu(null);
  };

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div 
      style={isMaximized ? { width: '98vw', height: '96vh', maxWidth: '100%' } : { width: '80vw', height: '90vh', maxWidth: '1200px' }} 
      className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative overflow-hidden transition-all duration-300"
    >
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <div className="flex items-center gap-3.5">
            <img 
              src={foundationLogo} 
              alt="AMPCG Logo" 
              className="h-11 w-auto object-contain rounded border border-slate-200/80 bg-white p-0.5 shadow-sm shrink-0" 
              onError={(e) => { e.currentTarget.src = headerLogo; }}
            />
            <div>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight leading-tight">AMP Client Support Email</h1>
                <p className="text-xs text-gray-500 font-medium">{today}</p>
            </div>
            <div className={`flex items-center gap-2 text-xs font-semibold px-2 py-1 rounded-full ${isOnline ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></span>
                {isOnline ? 'Online' : 'Offline'}
            </div>
            <button 
              onClick={() => setAutoRefreshEnabled(p => !p)} 
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all border ${
                autoRefreshEnabled 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100' 
                  : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
              }`}
              title="Toggle automatic mailbox polling every 15 seconds"
            >
              <span className={`w-2 h-2 rounded-full ${autoRefreshEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
              <span>{autoRefreshEnabled ? 'Auto-Sync: 15s ON' : 'Auto-Sync: Paused'}</span>
            </button>
        </div>
        <div className="flex items-center gap-2">
             <button onClick={handleRefresh} disabled={isRefreshing || !isOnline} className="p-2 rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed" title="Check for new mail">
                <svg className={`h-5 w-5 text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5m-5 0a9 9 0 109-9m-9 9a9 9 0 1118 0m-18 0a9 9 0 109 9" />
                </svg>
            </button>
            <button 
              onClick={() => setIsMaximized(m => !m)} 
              className="p-2 rounded-full hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-sm" 
              title={isMaximized ? "Restore Window Size" : "Enlarge Email Window"}
            >
              {isMaximized ? '🗗' : '🗖'}
            </button>
            <button onClick={onMinimize} className="p-2 rounded-full hover:bg-gray-200" title="Minimize">
              <svg className="h-5 w-5 text-gray-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </div>
      </header>
      {syncError && (
        <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-800 flex-shrink-0">
          <span className="font-medium truncate">Mail sync notice: {syncError}</span>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing || !isOnline}
            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold rounded shrink-0"
          >
            {isRefreshing ? 'Retrying...' : 'Retry Sync'}
          </button>
        </div>
      )}
      <div className="flex flex-1 overflow-hidden">
        {/* Folder Pane */}
        <aside className="w-64 border-r p-4 bg-gray-100 flex flex-col">
            <div className="text-center mb-4 pb-3 border-b border-gray-200">
                <img 
                  src={foundationLogo} 
                  alt="AMPCG Header Logo" 
                  className="w-full max-h-16 object-contain mx-auto rounded border border-slate-200 bg-white p-1 shadow-xs mb-2" 
                  onError={(e) => { e.currentTarget.src = headerLogo; }}
                />
                <h2 className="text-xs font-black text-gray-800 uppercase tracking-wider">Client Support Suite</h2>
            </div>
            <button onClick={onCompose} className="w-full py-3 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm mb-4">
                Compose New Email
            </button>
            <div className="space-y-2">
                <FolderButton name="Inbox" icon="📥" count={unreadCount} isActive={activeFolder === 'Inbox'} onClick={() => setActiveFolder('Inbox')} />
                <FolderButton name="System Updates" icon="🔔" count={systemUnreadCount} isActive={activeFolder === 'System Updates'} onClick={() => setActiveFolder('System Updates')} />
                <FolderButton name="Sent" icon="📤" count={sentEmails.length} isActive={activeFolder === 'Sent'} onClick={() => setActiveFolder('Sent')} />
                <FolderButton name="Trash" icon="🗑️" count={trashEmails.length} isActive={activeFolder === 'Trash'} onClick={() => setActiveFolder('Trash')} />
            </div>
            <div className="mt-auto pt-4 border-t border-gray-200">
                <button
                    onClick={onArchiveEmails}
                    disabled={!hasReadEmails}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gray-600 text-white font-semibold rounded-lg text-sm hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                    title={!hasReadEmails ? "No read emails to archive" : "Archive all read emails"}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
                        <path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" clipRule="evenodd" />
                    </svg>
                    Archive Read Emails
                </button>
            </div>
        </aside>
        
        {/* Email List Pane */}
        <div className="w-1/3 border-r overflow-y-auto bg-gray-50">
           {emails.length === 0 ? (
                <div className="p-4 text-center text-gray-500">This folder is empty.</div>
            ) : (
                <ul>
                {emails.map(email => (
                    <li key={email.id} onContextMenu={(e) => handleContextMenu(e, email)}>
                    <button
                        onClick={() => setSelectedEmailId(email.id)}
                        className={`w-full text-left p-4 border-b hover:bg-gray-100 transition-colors duration-150 ${selectedEmailId === email.id ? 'bg-blue-100 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}
                    >
                        <div className={`flex justify-between items-center text-sm ${(activeFolder === 'Inbox' || activeFolder === 'System Updates') && !email.read ? 'font-bold' : 'font-semibold'} text-gray-800`}>
                          <div className="flex items-center gap-2 truncate">
                            {(activeFolder === 'Inbox' || activeFolder === 'System Updates') && !email.read && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full flex-shrink-0" title="Unread"></div>}
                            <span className="truncate">{(activeFolder === 'Inbox' || activeFolder === 'System Updates') ? email.from : email.to}</span>
                          </div>
                          <span className={`text-xs flex-shrink-0 ml-2 ${(activeFolder === 'Inbox' || activeFolder === 'System Updates') && !email.read ? 'text-blue-600' : 'text-gray-500'}`}>
                              {new Date(email.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className={`text-sm truncate mt-1 ${(activeFolder === 'Inbox' || activeFolder === 'System Updates') && !email.read ? 'font-bold text-gray-900' : 'text-gray-700'}`}>
                          {email.category && <span className="inline-block mr-1.5 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-indigo-100 text-indigo-800">{email.category}</span>}
                          {email.subject}
                        </p>
                        <p className="text-xs text-gray-500 truncate mt-1">{email.body}</p>
                    </button>
                    </li>
                ))}
                </ul>
            )}
        </div>

        {/* Reading Pane */}
        <main className="flex-1 p-6 overflow-y-auto bg-white">
            {selectedEmail ? (
                <div>
                    <div className="border-b pb-4 mb-4 flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold mb-2 text-gray-800">{selectedEmail.subject}</h2>
                            <p className="text-sm text-gray-500">
                                <strong>From:</strong> {selectedEmail.from}
                            </p>
                            <p className="text-sm text-gray-500">
                                <strong>To:</strong> {selectedEmail.to}
                            </p>
                             <p className="text-sm text-gray-500">
                                <strong>Date:</strong> {new Date(selectedEmail.timestamp).toLocaleString()}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button 
                              onClick={() => setIsMessageEnlarged(true)} 
                              className="py-2 px-4 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-sm"
                              title="Enlarge selected email message in full screen modal"
                            >
                              <span>⤢</span>
                              <span>Enlarge Message</span>
                            </button>
                            {activeFolder !== 'Trash' && <button onClick={() => onCreateWorkflow(selectedEmail)} className="py-2 px-4 bg-purple-500 text-white text-sm font-semibold rounded-lg hover:bg-purple-600 transition-colors">Create Workflow</button>}
                            {activeFolder !== 'Trash' && <button onClick={() => onReply(selectedEmail)} className="py-2 px-4 bg-blue-500 text-white text-sm font-semibold rounded-lg hover:bg-blue-600 transition-colors">Reply</button>}
                            {activeFolder !== 'Trash' && <button onClick={handleDeleteEmail} className="py-2 px-4 bg-red-500 text-white text-sm font-semibold rounded-lg hover:bg-red-600 transition-colors">Delete</button>}
                        </div>
                    </div>
                    <div className="prose max-w-none text-gray-700">
                        {selectedEmail.htmlBody ? (
                            <div dangerouslySetInnerHTML={{ __html: selectedEmail.htmlBody.replace(/cid:headerlogo/gi, foundationLogo).replace(/cid:foundationlogo/gi, foundationLogo).replace(/\/header_logo\.png/gi, foundationLogo) }} />
                        ) : (
                            <p className="whitespace-pre-wrap">{selectedEmail.body}</p>
                        )}
                    </div>
                    {((selectedEmail.attachments && selectedEmail.attachments.length > 0) || selectedEmail.attachment) && (
                        <div className="mt-6 space-y-3">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                              Attachments ({((selectedEmail.attachments && selectedEmail.attachments.length > 0) ? selectedEmail.attachments : [selectedEmail.attachment!]).length})
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {((selectedEmail.attachments && selectedEmail.attachments.length > 0) ? selectedEmail.attachments : [selectedEmail.attachment!]).map((att, idx) => (
                                <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between shadow-sm hover:border-blue-300 transition-all">
                                    <div className="flex items-center gap-3 overflow-hidden mr-2">
                                        <span className="p-2 bg-blue-100 text-blue-600 rounded-lg text-base shrink-0">📎</span>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-800 truncate" title={att.filename}>{att.filename}</p>
                                            <p className="text-[10px] text-slate-500 font-mono truncate">{att.mimeType || 'Attached Document'}</p>
                                        </div>
                                    </div>
                                    <a
                                        href={`data:${att.mimeType || 'application/octet-stream'};base64,${att.content}`}
                                        download={att.filename}
                                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shrink-0"
                                    >
                                        <span>⬇️</span>
                                        <span>Download</span>
                                    </a>
                                </div>
                              ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                 <div className="flex items-center justify-center h-full text-gray-500">
                    <p>Select an email to read.</p>
                </div>
            )}
        </main>
      </div>
      {contextMenu && (
          <div 
              style={{ top: contextMenu.y, left: contextMenu.x }}
              className="fixed bg-white rounded-md shadow-lg border z-[1003] py-1 w-48 animate-fade-in-fast"
              onClick={(e) => e.stopPropagation()}
          >
              <button onClick={() => handleMenuAction('reply')} className="flex items-center gap-3 w-full text-left px-3 py-2 text-sm text-gray-800 hover:bg-gray-100">Reply</button>
              {(activeFolder === 'Inbox' || activeFolder === 'System Updates') && (
                  <button onClick={() => handleMenuAction('mark_unread')} className="flex items-center gap-3 w-full text-left px-3 py-2 text-sm text-gray-800 hover:bg-gray-100">Mark as Unread</button>
              )}
              {activeFolder !== 'Trash' && (
                  <button onClick={() => handleMenuAction('delete')} className="flex items-center gap-3 w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-gray-100">Delete</button>
              )}
          </div>
      )}

      {/* Enlarged Email Reader Modal Overlay */}
      {isMessageEnlarged && selectedEmail && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[2000] flex flex-col p-3 md:p-6 animate-fade-in overflow-hidden">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col h-full max-w-6xl mx-auto w-full overflow-hidden">
            {/* Enlarged Modal Top Header Bar */}
            <div className="bg-slate-900 text-white p-4 md:p-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="p-2.5 bg-indigo-600 text-white rounded-xl text-xl font-bold shrink-0">📧</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 bg-indigo-500/30 text-indigo-300 rounded text-[10px] font-bold uppercase tracking-wider">Enlarged Email View</span>
                    <span className="text-xs text-slate-400 font-mono">{new Date(selectedEmail.timestamp).toLocaleString()}</span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-black text-white mt-0.5 tracking-tight truncate">{selectedEmail.subject}</h2>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs text-slate-300 font-bold">
                  <span className="px-2 text-slate-400">Zoom:</span>
                  <button onClick={() => setReaderFontSize('normal')} className={`px-2 py-1 rounded-lg transition-all ${readerFontSize === 'normal' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-700'}`}>100%</button>
                  <button onClick={() => setReaderFontSize('large')} className={`px-2 py-1 rounded-lg transition-all ${readerFontSize === 'large' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-700'}`}>130%</button>
                  <button onClick={() => setReaderFontSize('xlarge')} className={`px-2 py-1 rounded-lg transition-all ${readerFontSize === 'xlarge' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-700'}`}>160%</button>
                </div>
                {activeFolder !== 'Trash' && (
                  <button 
                    onClick={() => { setIsMessageEnlarged(false); onReply(selectedEmail); }} 
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center gap-1.5"
                  >
                    <span>↩️</span>
                    <span>Reply</span>
                  </button>
                )}
                {activeFolder !== 'Trash' && (
                  <button 
                    onClick={() => { setIsMessageEnlarged(false); onCreateWorkflow(selectedEmail); }} 
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center gap-1.5"
                  >
                    <span>⚙️</span>
                    <span>Workflow</span>
                  </button>
                )}
                <button 
                  onClick={() => window.print()} 
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5"
                >
                  <span>🖨️</span>
                  <span>Print</span>
                </button>
                <button 
                  onClick={() => setIsMessageEnlarged(false)} 
                  className="px-3.5 py-2 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                >
                  <span>✕</span>
                  <span>Exit Reader</span>
                </button>
              </div>
            </div>

            {/* Enlarged Modal Email Metadata Header */}
            <div className="bg-slate-50 p-4 md:p-5 border-b border-slate-200 shrink-0 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Sender & Recipient</p>
                <p className="text-sm text-slate-900 font-semibold flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0">From</span>
                  <span className="select-all font-mono text-slate-800 text-xs md:text-sm">{selectedEmail.from}</span>
                </p>
                <p className="text-sm text-slate-900 font-semibold flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px] shrink-0">To</span>
                  <span className="select-all font-mono text-slate-700 text-xs md:text-sm">{selectedEmail.to}</span>
                </p>
              </div>
              <div className="space-y-1 md:text-right">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Folder & Delivery Info</p>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-wide">Folder Location: {activeFolder}</p>
                <p className="text-xs text-slate-600 font-mono">{new Date(selectedEmail.timestamp).toUTCString()}</p>
              </div>
            </div>

            {/* Enlarged Modal Email Body */}
            <div className="p-6 md:p-10 overflow-y-auto flex-1 bg-white">
              <div className={`prose max-w-none text-slate-800 leading-relaxed ${
                readerFontSize === 'normal' ? 'text-base' : readerFontSize === 'large' ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl'
              }`}>
                {selectedEmail.htmlBody ? (
                  <div dangerouslySetInnerHTML={{ __html: selectedEmail.htmlBody.replace(/cid:headerlogo/gi, foundationLogo).replace(/cid:foundationlogo/gi, foundationLogo).replace(/\/header_logo\.png/gi, foundationLogo) }} />
                ) : (
                  <p className="whitespace-pre-wrap font-sans">{selectedEmail.body}</p>
                )}
              </div>

              {((selectedEmail.attachments && selectedEmail.attachments.length > 0) || selectedEmail.attachment) && (
                <div className="mt-8 space-y-3">
                  <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                    Attached Documents ({((selectedEmail.attachments && selectedEmail.attachments.length > 0) ? selectedEmail.attachments : [selectedEmail.attachment!]).length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {((selectedEmail.attachments && selectedEmail.attachments.length > 0) ? selectedEmail.attachments : [selectedEmail.attachment!]).map((att, idx) => (
                      <div key={idx} className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl flex items-center justify-between gap-3 shadow-sm hover:bg-indigo-50 transition-all">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <span className="p-2.5 bg-indigo-600 text-white rounded-xl text-lg shadow-sm shrink-0">📎</span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate" title={att.filename}>{att.filename}</p>
                            <p className="text-xs text-indigo-700 font-mono mt-0.5 truncate">{att.mimeType || 'Attached File'}</p>
                          </div>
                        </div>
                        <a
                          href={`data:${att.mimeType || 'application/octet-stream'};base64,${att.content}`}
                          download={att.filename}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shrink-0"
                        >
                          <span>⬇️</span>
                          <span>Download</span>
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailClient;
