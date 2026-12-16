import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ClientHelpdeskInquiry, HelpdeskTicket, User, HelpdeskCategory } from '../types';

interface HelpdeskAdminProps {
  tickets: HelpdeskTicket[];
  users: User[];
  onUpdateTicket: (ticketId: string, updates: Partial<HelpdeskTicket>, replyMessage?: string) => void;
  onClose: () => void;
  currentUserName?: string;
}

type TicketPriority = HelpdeskTicket['priority'];
type TicketStatus = HelpdeskTicket['status'];

const StatusBadge: React.FC<{ status: TicketStatus }> = ({ status }) => {
    const styles: Record<TicketStatus, string> = {
      Open: 'bg-blue-100 text-blue-800',
      'In Progress': 'bg-yellow-100 text-yellow-800',
      Resolved: 'bg-green-100 text-green-800',
      Closed: 'bg-gray-100 text-gray-800',
    };
    return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${styles[status]}`}>{status}</span>;
};
  
const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
    const styles: Record<TicketPriority, string> = {
      Low: 'text-green-600',
      Medium: 'text-yellow-800',
      High: 'text-orange-700',
      Urgent: 'text-red-600 font-bold',
    };
    return <span className={`font-semibold ${styles[priority]}`}>{priority}</span>;
};

const allCategories: HelpdeskCategory[] = ['Billing', 'General', 'IT', 'Agent Support', 'Client Support', 'HR'];
const allPriorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const allStatuses: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

function mapInquiryToTicket(inq: ClientHelpdeskInquiry): HelpdeskTicket {
    return {
        id: inq.id,
        userId: 0,
        userName: inq.name || inq.email,
        clientEmail: inq.email,
        clientFileNumber: inq.fileNumber,
        source: inq.source || 'helpdesk.myampcg.online',
        subject: `${inq.inquiryNumber ? `[${inq.inquiryNumber}] ` : ''}${inq.subject}`,
        category: inq.category || 'Client Support',
        priority: inq.priority || 'Medium',
        description: inq.message,
        status: inq.status || 'Open',
        submittedDate: inq.submittedAt,
        lastUpdatedDate: inq.lastUpdatedAt || inq.submittedAt,
        attachment: inq.attachment ? { name: inq.attachment.name, content: inq.attachment.content } : undefined,
        updates: (inq.updates || []).map((u) => ({
            author: u.role === 'staff' ? u.author || 'Support Staff' : u.author || inq.name,
            message: u.message,
            timestamp: u.timestamp,
        })),
    };
}

const HelpdeskAdmin: React.FC<HelpdeskAdminProps> = ({ tickets, users, onUpdateTicket, onClose, currentUserName }) => {
    const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<TicketStatus | 'All'>('All');
    const [newReply, setNewReply] = useState('');
    const [externalInquiries, setExternalInquiries] = useState<HelpdeskTicket[]>([]);
    const [isSavingReply, setIsSavingReply] = useState(false);

    const [editableFields, setEditableFields] = useState<{
        status: TicketStatus;
        priority: TicketPriority;
        category: HelpdeskCategory;
    } | null>(null);

    const fetchExternalInquiries = useCallback(async () => {
        try {
            const res = await fetch('/api/public/helpdesk/staff-inquiries');
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.inquiries)) {
                setExternalInquiries(data.inquiries.map(mapInquiryToTicket));
            }
        } catch (err) {
            console.warn('Could not load client helpdesk inquiries:', err);
        }
    }, []);

    useEffect(() => {
        fetchExternalInquiries();
    }, [fetchExternalInquiries]);

    const combinedTickets = useMemo(() => {
        const map = new Map<string, HelpdeskTicket>();
        for (const ext of externalInquiries) {
            map.set(ext.id, ext);
        }
        for (const t of tickets) {
            if (!map.has(t.id)) map.set(t.id, t);
        }
        return Array.from(map.values());
    }, [tickets, externalInquiries]);

    const userMap = useMemo(() => {
        return users.reduce((acc, user) => {
            acc[user.id] = user;
            return acc;
        }, {} as Record<number, User>);
    }, [users]);

    const filteredTickets = useMemo(() => {
        return combinedTickets.filter(ticket => {
            const user = userMap[ticket.userId];
            const term = searchTerm.trim().toLowerCase();
            const searchMatch = term === '' ||
                ticket.subject.toLowerCase().includes(term) ||
                ticket.userName.toLowerCase().includes(term) ||
                ticket.id.toLowerCase().includes(term) ||
                (ticket.clientEmail && ticket.clientEmail.toLowerCase().includes(term)) ||
                (ticket.clientFileNumber && ticket.clientFileNumber.toLowerCase().includes(term)) ||
                (user && user.empId.toLowerCase().includes(term));
            
            const statusMatch = filterStatus === 'All' || ticket.status === filterStatus;

            return searchMatch && statusMatch;
        }).sort((a, b) => new Date(b.lastUpdatedDate).getTime() - new Date(a.lastUpdatedDate).getTime());
    }, [combinedTickets, searchTerm, filterStatus, userMap]);

    const selectedTicket = useMemo(() => {
        return combinedTickets.find(t => t.id === selectedTicketId);
    }, [combinedTickets, selectedTicketId]);

    useEffect(() => {
        if (selectedTicket) {
            setEditableFields({ status: selectedTicket.status, priority: selectedTicket.priority, category: selectedTicket.category });
        } else {
            setEditableFields(null);
        }
    }, [selectedTicket]);

    const handleSave = async () => {
        if (!selectedTicket || !editableFields) return;
        const updates: Partial<HelpdeskTicket> = {};
        if (editableFields.status !== selectedTicket.status) updates.status = editableFields.status;
        if (editableFields.priority !== selectedTicket.priority) updates.priority = editableFields.priority;
        if (editableFields.category !== selectedTicket.category) updates.category = editableFields.category;

        const trimmedReply = newReply.trim();
        if (selectedTicket.id.startsWith('HD-EXT-')) {
            setIsSavingReply(true);
            try {
                const res = await fetch(`/api/public/helpdesk/inquiries/${encodeURIComponent(selectedTicket.id)}/reply`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status: editableFields.status,
                        priority: editableFields.priority,
                        category: editableFields.category,
                        replyMessage: trimmedReply || undefined,
                        staffName: currentUserName || 'Support Staff',
                    }),
                });
                const data = await res.json();
                if (res.ok && data.success && data.inquiry) {
                    const mapped = mapInquiryToTicket(data.inquiry);
                    setExternalInquiries(prev => prev.map(item => (item.id === mapped.id ? mapped : item)));
                }
            } finally {
                setIsSavingReply(false);
            }
        } else {
            onUpdateTicket(selectedTicket.id, updates, trimmedReply || undefined);
        }
        setNewReply('');
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl border-t-8 border-gray-700 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Helpdesk Administration</h1>
                    <p className="text-xs text-gray-500">Internal Staff Tickets &amp; Client Inquiries (helpdesk.myampcg.online)</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={fetchExternalInquiries} className="px-3 py-1.5 text-xs font-semibold bg-white border border-gray-300 rounded-lg hover:bg-gray-100">
                        Sync Client Inquiries
                    </button>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
                </div>
            </header>
            <div className="flex flex-1 overflow-hidden">
                <aside className="w-1/3 border-r flex flex-col bg-gray-50">
                    <div className="p-2 border-b">
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Search subject, email, File #, or ID..."
                            className="w-full p-2 border rounded-md"
                        />
                        <div className="flex gap-1 mt-2">
                            {(['All', 'Open', 'In Progress', 'Resolved', 'Closed'] as const).map(f => (
                                <button key={f} onClick={() => setFilterStatus(f)} className={`flex-1 py-1 px-2 rounded text-xs font-semibold ${filterStatus === f ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="overflow-y-auto">
                        {filteredTickets.map(ticket => {
                            const user = userMap[ticket.userId];
                            const userDisplay = user ? `${ticket.userName} (${user.empId})` : `${ticket.userName}${ticket.clientEmail ? ` · ${ticket.clientEmail}` : ''}`;
                            return (
                            <button key={ticket.id} onClick={() => setSelectedTicketId(ticket.id)} className={`w-full text-left p-3 border-b hover:bg-gray-100 ${selectedTicketId === ticket.id ? 'bg-blue-100' : ''}`}>
                                <div className="flex justify-between items-start gap-2">
                                    <p className="font-bold text-gray-800 truncate">{ticket.subject}</p>
                                    <PriorityBadge priority={ticket.priority} />
                                </div>
                                <div className="flex justify-between items-center text-xs mt-1 gap-2">
                                    <span className="text-gray-600 truncate" title={userDisplay}>{userDisplay}</span>
                                    <StatusBadge status={ticket.status} />
                                </div>
                                {ticket.source && ticket.source !== 'staff' && (
                                    <p className="text-[10px] font-mono text-sky-700 mt-1">
                                        {ticket.source}{ticket.clientFileNumber ? ` · ${ticket.clientFileNumber}` : ''}
                                    </p>
                                )}
                            </button>
                        )})}
                    </div>
                </aside>
                <main className="flex-1 flex flex-col overflow-hidden">
                    {selectedTicket && editableFields ? (
                        <>
                            <div className="p-4 border-b">
                                <h2 className="text-xl font-bold text-gray-800">{selectedTicket.subject}</h2>
                                {(() => {
                                    const submitter = userMap[selectedTicket.userId];
                                    const submitterDisplay = submitter ? `${selectedTicket.userName} (${submitter.empId})` : selectedTicket.userName;
                                    return (
                                        <p className="text-sm text-gray-600">
                                            #{selectedTicket.id} by {submitterDisplay}
                                            {selectedTicket.clientEmail ? ` (${selectedTicket.clientEmail})` : ''}
                                            {selectedTicket.clientFileNumber ? ` · File # ${selectedTicket.clientFileNumber}` : ''}
                                            {' '}on {new Date(selectedTicket.submittedDate).toLocaleString()}
                                        </p>
                                    );
                                })()}
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-sm font-medium">Status</label>
                                        <select value={editableFields.status} onChange={e => setEditableFields({...editableFields, status: e.target.value as TicketStatus})} className="w-full p-2 border rounded-md bg-white">
                                            {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium">Priority</label>
                                        <select value={editableFields.priority} onChange={e => setEditableFields({...editableFields, priority: e.target.value as TicketPriority})} className="w-full p-2 border rounded-md bg-white">
                                            {allPriorities.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium">Category</label>
                                        <select value={editableFields.category} onChange={e => setEditableFields({...editableFields, category: e.target.value as HelpdeskCategory})} className="w-full p-2 border rounded-md bg-white">
                                            {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-3 max-h-96 overflow-y-auto bg-gray-50 p-2 rounded border">
                                    {selectedTicket.updates.map((update, index) => (
                                        <div key={index} className={`p-3 rounded-lg ${update.author === 'Support Staff' || update.author === currentUserName ? 'bg-green-50' : 'bg-gray-100'}`}>
                                            <p className="font-bold text-sm">{update.author} <span className="font-normal text-xs text-gray-500 ml-2">{new Date(update.timestamp).toLocaleString()}</span></p>
                                            <p className="text-sm mt-1 whitespace-pre-wrap">{update.message}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="p-4 border-t bg-gray-50">
                                <textarea value={newReply} onChange={e => setNewReply(e.target.value)} placeholder="Add a new reply as Support Staff (emailed to client on external inquiries)..." rows={3} className="w-full p-2 border rounded-md resize-none" />
                                <div className="flex justify-end mt-2">
                                    <button onClick={handleSave} disabled={isSavingReply} className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:bg-gray-400">
                                        {isSavingReply ? 'Saving & Emailing...' : 'Save Changes & Reply'}
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-gray-600">
                            <p>Select a ticket or client inquiry to view its details and reply.</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default HelpdeskAdmin;