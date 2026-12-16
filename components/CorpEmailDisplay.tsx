import React, { useState, useEffect } from 'react';
import { Email } from '../types';

interface CorpEmailDisplayProps {
  onClose: () => void;
  view: 'inbox' | 'sent';
  emails: Email[];
  onSetEmailRead?: (id: string) => void;
  onReply: (email: Email) => void;
}

const CorpEmailDisplay: React.FC<CorpEmailDisplayProps> = ({ onClose, view, emails, onSetEmailRead, onReply }) => {
  const sortedEmails = [...emails].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(sortedEmails.length > 0 ? sortedEmails[0] : null);

  useEffect(() => {
    if (selectedEmail && view === 'inbox' && !selectedEmail.read && onSetEmailRead) {
        onSetEmailRead(selectedEmail.id);
    }
  }, [selectedEmail, view, onSetEmailRead]);
  
  const handleSelectEmail = (email: Email) => {
    setSelectedEmail(email);
  };

  const title = view === 'inbox' ? 'Inbox' : 'Sent Emails';

  return (
    <div style={{ width: '80vw', height: '90vh', maxWidth: '1200px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative overflow-hidden">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      <div className="flex flex-1 overflow-hidden">
        {/* Email List Pane */}
        <aside className="w-1/3 border-r overflow-y-auto bg-gray-50">
          {sortedEmails.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No emails to display.</div>
          ) : (
            <ul>
              {sortedEmails.map(email => (
                <li key={email.id}>
                  <button
                    onClick={() => handleSelectEmail(email)}
                    className={`w-full text-left p-4 border-b hover:bg-gray-100 transition-colors duration-150 ${selectedEmail?.id === email.id ? 'bg-blue-100 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}
                  >
                    <div className={`flex justify-between items-center text-sm ${view === 'inbox' && !email.read ? 'font-bold' : 'font-semibold'} text-gray-800`}>
                      <span className="truncate">{view === 'inbox' ? email.from : email.to}</span>
                      <span className={`text-xs flex-shrink-0 ml-2 ${view === 'inbox' && !email.read ? 'text-blue-600' : 'text-gray-500'}`}>{new Date(email.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className={`text-sm truncate mt-1 ${view === 'inbox' && !email.read ? 'font-bold text-gray-900' : 'text-gray-700'}`}>{email.subject}</p>
                    <p className="text-xs text-gray-500 truncate mt-1">{email.body}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
        {/* Email Content Pane */}
        <main className="flex-1 p-6 overflow-y-auto bg-white">
          {selectedEmail ? (
            <div>
              <h2 className="text-2xl font-bold mb-2 text-gray-800">{selectedEmail.subject}</h2>
              <div className="border-b pb-4 mb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-600 mr-3">
                            {view === 'inbox' ? selectedEmail.from.charAt(0).toUpperCase() : selectedEmail.to.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p className="font-semibold text-gray-700">{view === 'inbox' ? `From: ${selectedEmail.from}` : `To: ${selectedEmail.to}`}</p>
                            <p className="text-sm text-gray-500">On: {new Date(selectedEmail.timestamp).toLocaleString()}</p>
                        </div>
                    </div>
                    {view === 'inbox' && (
                        <button onClick={() => onReply(selectedEmail)} className="py-2 px-5 bg-blue-500 text-white text-sm font-semibold rounded-lg hover:bg-blue-600 transition-colors">
                            Reply
                        </button>
                    )}
                  </div>
              </div>
              <div className="prose max-w-none text-gray-700">
                <p className="whitespace-pre-wrap">{selectedEmail.body}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <p>Select an email to read.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default CorpEmailDisplay;