
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { HelpdeskTicket, User, HelpdeskCategory } from '../types';
import { blobToBase64 } from '../services/emailService';

interface HelpdeskProps {
  currentUser: User;
  tickets: HelpdeskTicket[];
  onAddTicket: (ticketData: Omit<HelpdeskTicket, 'id' | 'userId' | 'userName' | 'submittedDate' | 'lastUpdatedDate' | 'status' | 'updates'>) => void;
  onUpdateTicket: (ticketId: string, message: string, newStatus?: HelpdeskTicket['status']) => void;
  onClose: () => void;
  initialTicketId?: string | null;
}

type TicketPriority = HelpdeskTicket['priority'];

const StatusBadge: React.FC<{ status: HelpdeskTicket['status'] }> = ({ status }) => {
  const styles = {
    Open: 'bg-blue-100 text-blue-800',
    'In Progress': 'bg-yellow-100 text-yellow-800',
    Resolved: 'bg-green-100 text-green-800',
    Closed: 'bg-gray-100 text-gray-800',
  };
  return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${styles[status]}`}>{status}</span>;
};

const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
    const styles = {
      Low: 'text-green-600',
      Medium: 'text-yellow-800',
      High: 'text-orange-700',
      Urgent: 'text-red-600 font-bold',
    };
    return <span className={`font-semibold ${styles[priority]}`}>{priority}</span>;
};


const Helpdesk: React.FC<HelpdeskProps> = ({ currentUser, tickets = [], onAddTicket, onUpdateTicket, onClose, initialTicketId }) => {
  const [activeTab, setActiveTab] = useState('submit');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(initialTicketId || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [portalUrl, setPortalUrl] = useState('/?portal=helpdesk');
  
  // Form state
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<HelpdeskCategory>('IT');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; content: string; } | null>(null);
  const [newReply, setNewReply] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedTicket = useMemo(() => tickets.find(t => t.id === selectedTicketId), [tickets, selectedTicketId]);

  useEffect(() => {
    if (initialTicketId) {
      setActiveTab('view');
      setSelectedTicketId(initialTicketId);
    }
  }, [initialTicketId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicket?.updates]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        alert('Attachment size cannot exceed 100MB.');
        return;
      }
      const base64Content = await blobToBase64(file);
      const dataUrl = `data:${file.type};base64,${base64Content}`;
      setAttachment({ name: file.name, content: dataUrl });
    }
  };

  const resetForm = () => {
    setSubject('');
    setCategory('IT');
    setPriority('Medium');
    setDescription('');
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    onAddTicket({ subject, category, priority, description, attachment: attachment || undefined });
    setTimeout(() => {
        resetForm();
        setIsSubmitting(false);
        setActiveTab('view');
    }, 1500);
  };
  
  const handleAddReply = () => {
    if (!selectedTicketId || !newReply.trim()) return;
    onUpdateTicket(selectedTicketId, newReply.trim());
    setNewReply('');
  };

  const handleResolveTicket = () => {
    if (!selectedTicket) return;
    onUpdateTicket(selectedTicket.id, "Ticket marked as resolved.", 'Resolved');
  };

  const renderSubmitTicket = () => (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {isSubmitting ? (
            <div className="text-center py-10">
                <p className="font-semibold text-green-600">Ticket submitted successfully!</p>
            </div>
        ) : (
        <>
            <input type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" className="w-full p-2 border rounded-md" required />
            <div className="grid grid-cols-2 gap-4">
                <select value={category} onChange={e => setCategory(e.target.value as HelpdeskCategory)} className="w-full p-2 border rounded-md bg-white">
                    <option value="IT">IT</option>
                    <option value="Billing">Billing</option>
                    <option value="General">General</option>
                    <option value="Agent Support">Agent Support</option>
                    <option value="Client Support">Client Support</option>
                    <option value="HR">HR</option>
                </select>
                <select value={priority} onChange={e => setPriority(e.target.value as TicketPriority)} className="w-full p-2 border rounded-md bg-white">
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                </select>
            </div>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your issue in detail..." rows={6} className="w-full p-2 border rounded-md resize-none" required />
            <div>
                <label className="block text-sm font-medium text-gray-700">Attachment (optional)</label>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100" />
                {attachment && <p className="text-xs text-gray-600 mt-1">Selected: {attachment.name}</p>}
            </div>
            <button type="submit" className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Submit Ticket</button>
        </>
        )}
    </form>
  );

  const renderViewTickets = () => {
    if (selectedTicket) {
      return (
        <div className="p-6 flex flex-col h-full">
          <button onClick={() => setSelectedTicketId(null)} className="text-sm text-blue-600 hover:underline mb-4 self-start">&larr; Back to Ticket List</button>
          <div className="border-b pb-3 mb-3">
              <h3 className="text-xl font-bold">{selectedTicket.subject}</h3>
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                  <span>#{selectedTicket.id.split('-')[1]}</span>
                  <StatusBadge status={selectedTicket.status} />
                  <PriorityBadge priority={selectedTicket.priority} />
              </div>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {selectedTicket.updates.map((update, index) => (
              <div key={index} className={`p-3 rounded-lg ${update.author === 'You' ? 'bg-blue-50' : 'bg-gray-100'}`}>
                <p className="font-bold text-sm">{update.author} <span className="font-normal text-xs text-gray-500 ml-2">{new Date(update.timestamp).toLocaleString()}</span></p>
                <p className="text-sm mt-1 whitespace-pre-wrap">{update.message}</p>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          {selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex gap-2">
                <textarea value={newReply} onChange={e => setNewReply(e.target.value)} placeholder="Add a reply..." rows={2} className="flex-1 p-2 border rounded-md resize-none" />
                <button onClick={handleAddReply} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Reply</button>
              </div>
              <button onClick={handleResolveTicket} className="mt-2 py-2 px-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">Resolve Ticket</button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="overflow-y-auto">
        {tickets.length > 0 ? tickets.map(ticket => (
          <button key={ticket.id} onClick={() => setSelectedTicketId(ticket.id)} className="w-full text-left p-4 border-b hover:bg-gray-50">
            <div className="flex justify-between items-center">
              <p className="font-bold text-gray-800 truncate">{ticket.subject}</p>
              <StatusBadge status={ticket.status} />
            </div>
            <div className="flex justify-between items-center text-xs mt-1 text-gray-500">
              <span>#{ticket.id.split('-')[1]}</span>
              <span>{new Date(ticket.lastUpdatedDate).toLocaleDateString()}</span>
            </div>
          </button>
        )) : <p className="p-8 text-center text-gray-600">You have not submitted any tickets.</p>}
      </div>
    );
  };

  const renderPortal = () => (
    <div className="w-full h-[60vh] flex flex-col bg-slate-50">
      <div className="bg-slate-100 p-3 text-xs text-slate-700 border-b flex flex-wrap justify-between items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600">Active Portal Source:</span>
          <select 
            value={portalUrl} 
            onChange={e => setPortalUrl(e.target.value)} 
            className="p-1 border rounded bg-white text-xs font-semibold text-slate-800"
          >
            <option value="/?portal=helpdesk">helpdesk.myampcg.online (Live App Preview)</option>
            <option value="/?portal=client">myampcg.online Client Portal (Live App Preview)</option>
            <option value="https://helpdesk.myampcg.online">https://helpdesk.myampcg.online (Production)</option>
            <option value="https://myampcg.online">https://myampcg.online (Production)</option>
            <option value="https://helpdesk-chat-widget.ai.studio">Chat Widget Portal</option>
            <option value="https://www.ampcgllp.com/helpdesk">www.ampcgllp.com/helpdesk</option>
          </select>
        </div>
        <a href={portalUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-bold">Open in New Tab &rarr;</a>
      </div>
      <iframe
        id="helpdesk-iframe"
        src={portalUrl}
        className="w-full flex-1 border-0"
        title="Helpdesk Embedded Portal"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      />
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-gray-700 max-h-[85vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Helpdesk Support</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      <div className="flex border-b flex-shrink-0">
        <button onClick={() => { setActiveTab('submit'); setSelectedTicketId(null); }} className={`flex-1 p-3 font-semibold ${activeTab === 'submit' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}>Submit a Ticket</button>
        <button onClick={() => { setActiveTab('view'); setSelectedTicketId(null); }} className={`flex-1 p-3 font-semibold ${activeTab === 'view' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}>View My Tickets</button>
        <button onClick={() => { setActiveTab('portal'); setSelectedTicketId(null); }} className={`flex-1 p-3 font-semibold ${activeTab === 'portal' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}>Live Helpdesk Portal</button>
      </div>
      <div className="flex-1 overflow-hidden">
        {activeTab === 'submit' ? renderSubmitTicket() : activeTab === 'view' ? renderViewTickets() : renderPortal()}
      </div>
    </div>
  );
};

export default Helpdesk;
