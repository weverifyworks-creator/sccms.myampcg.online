import React, { useState, useEffect } from 'react';
import { Mail, Inbox, Send, Archive, Trash2, Edit, AlertCircle, Trash, RefreshCw } from 'lucide-react';
import { useAuth } from '../src/components/AuthProvider';
import { db, collection, query, where, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from '../src/services/storage';
import { useNavigate } from 'react-router-dom';

interface Email {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  folder: 'INBOX' | 'SENT' | 'TRASH' | 'ARCHIVE';
  status: 'UNREAD' | 'READ';
  ownerId?: string;
}

const ClientMailbox: React.FC = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [emails, setEmails] = useState<Email[]>([]);
  const [activeFolder, setActiveFolder] = useState<'INBOX' | 'SENT' | 'TRASH' | 'ARCHIVE'>('INBOX');
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [composeModal, setComposeModal] = useState(false);
  const [composeData, setComposeData] = useState({to: "", subject: "", body: ""});

  const [isSyncing, setIsSyncing] = useState(false);
  const userEmail = userData?.email || user?.email || '';

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await fetch('/api/mailbox/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.uid, email: userEmail })
      });
    } catch (err) {
      console.error("Manual sync error", err);
    }
    setTimeout(() => setIsSyncing(false), 1000);
  };

  useEffect(() => {
    if (!userEmail) return;
    
    // Subscribe to emails involving this user
    const unsub = onSnapshot(collection(db, 'emails'), (snapshot) => {
      const emailList: Email[] = [];
      snapshot.forEach(doc => {
        const data = doc.data() as Email;
        if (data.to === userEmail || data.from === userEmail || data.ownerId === user.uid) {
          emailList.push(data);
        }
      });
      // Sort by timestamp
      emailList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setEmails(emailList);
    });
    
    // Auto-sync polling every 30 seconds
    const intervalId = setInterval(async () => {
      try {
        await fetch('/api/mailbox/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.uid, email: userEmail })
        });
      } catch (err) {
        console.error("Auto-sync error", err);
      }
    }, 30000); // 30 seconds

    return () => {
      unsub();
      clearInterval(intervalId);
    };
  }, [userEmail, user?.uid]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const newEmail: Email = {
      id: Math.random().toString(36).substring(2, 10),
      from: userEmail,
      to: composeData.to,
      subject: composeData.subject,
      body: composeData.body,
      timestamp: new Date().toISOString(),
      folder: 'SENT',
      status: 'READ',
      ownerId: user?.uid
    };
    await setDoc(doc(db, 'emails', newEmail.id), newEmail);

    if (composeData.to.toLowerCase() === "helpdesk@identityverified.site") {
      const ticketId = "TKT-" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const ticket = {
        id: ticketId,
        userId: user?.uid || "guest",
        userName: user?.name || userEmail || "User",
        category: "General",
        title: composeData.subject || "Helpdesk Request",
        description: composeData.body,
        priority: "Medium",
        status: "Open",
        submittedDate: new Date().toISOString(),
        lastUpdatedDate: new Date().toISOString(),
        updates: [{ date: new Date().toISOString(), by: "System", message: "Ticket created from email." }]
      };
      await setDoc(doc(db, "helpdesk_tickets", ticketId), ticket);

      const autoReply: Email = {
        id: Math.random().toString(36).substring(2, 10),
        from: "helpdesk@identityverified.site",
        to: userEmail,
        subject: `Re: ${composeData.subject} [Ticket: ${ticketId}]`,
        body: `Thank you for contacting the helpdesk. Your request has been received and a ticket has been created.

Ticket Number: ${ticketId}

Our team will review your request and get back to you shortly.

Best regards,
Multi Organizational Support Helpdesk`,
        timestamp: new Date().toISOString(),
        folder: "INBOX",
        status: "UNREAD",
        ownerId: user?.uid
      };
      await setDoc(doc(db, "emails", autoReply.id), autoReply);
    }

    setComposeModal(false);
    setComposeData({ to: 'helpdesk@weverify.works', subject: '', body: '' });
  };

  const handleMarkRead = async (email: Email) => {
    if (email.status === 'UNREAD') {
      await updateDoc(doc(db, 'emails', email.id), { status: 'READ' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center space-x-4 mb-8">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center border border-teal-100 shadow-lg shadow-teal-500/10">
            <Mail className="w-8 h-8 text-teal-600" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Secure Mailbox</h1>
            <p className="text-slate-500 font-medium">Manage your correspondence and notifications securely.</p>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row gap-6">
          <div className="w-full md:w-64 space-y-2">
            <button 
              onClick={() => setComposeModal(true)}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center space-x-2 mb-4"
            >
              <Edit className="w-4 h-4" />
              <span>Compose</span>
            </button>
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="w-full py-4 bg-teal-50 text-teal-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-teal-100 transition-all shadow-sm border border-teal-100 flex items-center justify-center space-x-2 mb-4 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Mailbox'}</span>
            </button>
            {[
              { id: 'INBOX', label: 'Inbox', icon: Inbox },
              { id: 'SENT', label: 'Sent', icon: Send },
            ].map(folder => (
              <button 
                key={folder.id}
                onClick={() => { setActiveFolder(folder.id as any); setSelectedEmail(null); }}
                className={`w-full flex items-center p-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeFolder === folder.id ? 'bg-white shadow-sm border border-slate-200 text-slate-900' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <folder.icon className={`w-4 h-4 mr-3 ${activeFolder === folder.id ? 'text-teal-500' : ''}`} />
                {folder.label}
              </button>
            ))}
          </div>

          <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden min-h-[600px] flex">
            {/* Email List */}
            <div className={`w-full md:w-1/3 border-r border-slate-100 overflow-y-auto ${selectedEmail ? 'hidden md:block' : 'block'}`}>
              {emails.filter(e => e.folder === activeFolder || (activeFolder === 'SENT' && e.from === userEmail)).length === 0 ? (
                <div className="p-10 text-center text-slate-400">
                  <Mail className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="font-bold text-xs uppercase tracking-widest">No messages</p>
                </div>
              ) : (
                emails.filter(e => e.folder === activeFolder || (activeFolder === 'SENT' && e.from === userEmail)).map(email => (
                  <div 
                    key={email.id}
                    onClick={() => { setSelectedEmail(email); handleMarkRead(email); }}
                    className={`p-4 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors ${selectedEmail?.id === email.id ? 'bg-teal-50/30' : ''} ${email.status === 'UNREAD' ? 'bg-white' : 'opacity-70'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className={`text-xs font-bold ${email.status === 'UNREAD' ? 'text-slate-900' : 'text-slate-600'} truncate mr-2`}>
                        {activeFolder === 'SENT' ? `To: ${email.to}` : email.from}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 whitespace-nowrap">{new Date(email.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className={`text-sm mb-1 truncate ${email.status === 'UNREAD' ? 'font-bold text-slate-800' : 'text-slate-600'}`}>{email.subject}</p>
                  </div>
                ))
              )}
            </div>

            {/* Email Detail */}
            <div className={`w-full md:w-2/3 flex flex-col bg-slate-50/30 ${selectedEmail ? 'block' : 'hidden md:flex'}`}>
              {selectedEmail ? (
                <div className="flex-1 p-8 flex flex-col h-full">
                  <div className="mb-6">
                    <button className="md:hidden mb-4 text-slate-400 font-bold text-xs" onClick={() => setSelectedEmail(null)}>
                      &larr; Back to list
                    </button>
                    <h2 className="text-2xl font-black text-slate-900 mb-4">{selectedEmail.subject}</h2>
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{selectedEmail.from}</p>
                        <p className="text-xs text-slate-500">to {selectedEmail.to}</p>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{new Date(selectedEmail.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex-1 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm overflow-y-auto whitespace-pre-wrap text-slate-700">
                    {selectedEmail.body}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center border border-slate-100 shadow-sm mb-4">
                    <Mail className="w-8 h-8 text-slate-200" />
                  </div>
                  <h3 className="font-black text-slate-900">Select an email</h3>
                  <p className="text-sm text-slate-500">Choose a conversation to view its contents.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {composeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-black text-slate-900 uppercase tracking-widest text-sm">New Message</h3>
              <button onClick={() => setComposeModal(false)} className="text-slate-400 hover:text-slate-900"><Trash className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSend} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-2">To</label>
                <input required type="text" value={composeData.to} onChange={e => setComposeData({...composeData, to: e.target.value})} className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-2">Subject</label>
                <input required type="text" value={composeData.subject} onChange={e => setComposeData({...composeData, subject: e.target.value})} className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-2">Message</label>
                <textarea required rows={8} value={composeData.body} onChange={e => setComposeData({...composeData, body: e.target.value})} className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"></textarea>
              </div>
              <div className="pt-4 flex justify-end">
                <button type="submit" className="px-6 py-3 bg-teal-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-teal-700 transition-colors shadow-lg flex items-center space-x-2">
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientMailbox;
