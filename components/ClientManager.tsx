
import React, { useState, useMemo } from 'react';
import { Lead, Invoice, Task, WorkflowItem, SignatureRecord, User, LeadHistoryEntry } from '../types';

interface Client {
    id: string; // email
    name: string;
    email: string;
    companyName?: string;
    phone?: string;
    sourceLeadId?: string;
}

interface ClientManagerProps {
    onClose: () => void;
    leads: Lead[];
    invoices: Invoice[];
    tasks: Task[];
    workflowItems: WorkflowItem[];
    signatureRecords: SignatureRecord[];
    currentUser: User;
    onUpdateLeads: (leads: Lead[]) => void;
    onAddTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt'>) => void;
    onUpdateTask: (task: Task) => void;
    addNoteToClientProfile: (clientInfo: { email: string; name?: string }, noteText: string) => void;
}

const ClientManager: React.FC<ClientManagerProps> = ({ onClose, leads, invoices, tasks, workflowItems, signatureRecords, currentUser, onUpdateLeads, onAddTask, onUpdateTask, addNoteToClientProfile }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState('Profile');
    const [showNotesSidebar, setShowNotesSidebar] = useState(false);
    const [persistentNoteText, setPersistentNoteText] = useState('');

    const clients: Client[] = useMemo(() => {
        const clientMap = new Map<string, Client>();

        leads.forEach(lead => {
            if (lead.email) {
                const email = lead.email.toLowerCase();
                if (!clientMap.has(email)) {
                    clientMap.set(email, {
                        id: email,
                        name: lead.fullName,
                        email: lead.email,
                        companyName: lead.companyName,
                        phone: lead.phone,
                        sourceLeadId: lead.id
                    });
                }
            }
        });

        invoices.forEach(invoice => {
            if (invoice.email) {
                const email = invoice.email.toLowerCase();
                if (!clientMap.has(email)) {
                    clientMap.set(email, {
                        id: email,
                        name: invoice.client,
                        email: invoice.email,
                    });
                }
            }
        });
        return Array.from(clientMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [leads, invoices]);

    const filteredClients = useMemo(() => {
        if (!searchTerm.trim()) return clients;
        const term = searchTerm.toLowerCase();
        return clients.filter(c => c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term));
    }, [clients, searchTerm]);

    const selectedClientDetails = useMemo(() => {
        if (!selectedClientId) return null;
        const client = clients.find(c => c.id === selectedClientId);
        if (!client) return null;

        const leadProfile = leads.find(l => l.email.toLowerCase() === client.email.toLowerCase());
        const clientInvoices = invoices.filter(i => i.email.toLowerCase() === client.email.toLowerCase());
        const clientTasks = tasks.filter(t => t.clientEmail && t.clientEmail.toLowerCase() === client.email.toLowerCase());
        const clientSignatures = signatureRecords.filter(s => s.clientEmail.toLowerCase() === client.email.toLowerCase());
        
        const timeline: { date: Date, type: string, data: any }[] = [];
        if (leadProfile?.history) {
            leadProfile.history.forEach(h => timeline.push({ date: new Date(h.timestamp), type: 'Note', data: h }));
        }
        clientInvoices.forEach(i => timeline.push({ date: new Date(i.date), type: 'Invoice', data: i }));
        clientSignatures.forEach(s => timeline.push({ date: new Date(s.timestamp), type: 'Signature', data: s }));
        
        timeline.sort((a,b) => b.date.getTime() - a.date.getTime());

        return { client, leadProfile, invoices: clientInvoices, tasks: clientTasks, signatures: clientSignatures, timeline };
    }, [selectedClientId, clients, leads, invoices, tasks, signatureRecords]);

    React.useEffect(() => {
        if (selectedClientDetails?.leadProfile?.persistentNotes) {
            setPersistentNoteText(selectedClientDetails.leadProfile.persistentNotes);
        } else {
            setPersistentNoteText('');
        }
    }, [selectedClientDetails]);
    
    
    const handleSavePersistentNote = () => {
        if (!selectedClientDetails?.leadProfile) return;
        const updatedLeads = leads.map(l => l.id === selectedClientDetails.leadProfile!.id ? { ...l, persistentNotes: persistentNoteText } : l);
        onUpdateLeads(updatedLeads);
        alert('Persistent note saved successfully.');
    };

    const [newNote, setNewNote] = useState('');
    const handleAddNote = () => {
        if (newNote.trim() && selectedClientDetails) {
            addNoteToClientProfile({ email: selectedClientDetails.client.email, name: selectedClientDetails.client.name }, newNote);
            setNewNote('');
        }
    };
    
    const [newTask, setNewTask] = useState({ title: '', dueDate: '' });
    const handleAddTask = () => {
        if (newTask.title.trim() && newTask.dueDate && selectedClientDetails) {
            onAddTask({
                title: newTask.title,
                dueDate: newTask.dueDate,
                priority: 'Medium',
                status: 'To-Do',
                clientEmail: selectedClientDetails.client.email,
            });
            setNewTask({ title: '', dueDate: '' });
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl border-t-8 border-blue-600 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Client Manager</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <div className="flex flex-1 overflow-hidden">
                <aside className="w-1/3 border-r flex flex-col bg-gray-50">
                    <div className="p-2 border-b"><input type="search" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder={`Search ${clients.length} clients...`} className="w-full p-2 border rounded-md" /></div>
                    <div className="overflow-y-auto">
                        {filteredClients.map(client => (
                            <button key={client.id} onClick={() => setSelectedClientId(client.id)} className={`w-full text-left p-3 border-b hover:bg-gray-100 ${selectedClientId === client.id ? 'bg-blue-100 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}>
                                <p className="font-bold text-gray-800 truncate">{client.name}</p>
                                <p className="text-sm text-gray-600 truncate">{client.email}</p>
                            </button>
                        ))}
                    </div>
                </aside>
                <main className="flex-1 flex flex-col overflow-hidden">
                    {selectedClientDetails ? (
                        <>
                            <div className="p-4 border-b">
                                <div className="flex justify-between items-center"><h2 className="text-xl font-bold text-gray-800">{selectedClientDetails.client.name}</h2><button onClick={() => setShowNotesSidebar(!showNotesSidebar)} className="text-blue-600 hover:text-blue-800 text-sm font-semibold">
{showNotesSidebar ? 'Hide Notes' : 'Show Persistent Notes'}</button></div><p className="text-sm text-gray-600">{selectedClientDetails.client.companyName || selectedClientDetails.client.email}</p></div>
                            <div className="border-b flex">
                                {['Profile', 'Timeline', 'Tasks', 'Documents'].map(tab => <button key={tab} onClick={() => setActiveTab(tab)} className={`py-2 px-4 text-sm font-semibold ${activeTab === tab ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}>{tab}</button>)}
                            </div>
                            <div className="flex-1 flex overflow-hidden">
                                <div className="flex-1 overflow-y-auto p-4">
                                
                                {activeTab === 'Profile' && (
                                    selectedClientDetails.leadProfile ? (
                                        <div className="space-y-2 text-sm">
                                            <p><strong>Full Name:</strong> {selectedClientDetails.leadProfile.fullName}</p>
                                            <p><strong>Email:</strong> {selectedClientDetails.leadProfile.email}</p>
                                            <p><strong>Phone:</strong> {selectedClientDetails.leadProfile.phone || 'N/A'}</p>
                                            <p><strong>Company:</strong> {selectedClientDetails.leadProfile.companyName || 'N/A'}</p>
                                            <p><strong>Status:</strong> {selectedClientDetails.leadProfile.status}</p>
                                        </div>
                                    ) : <p>Basic client profile. More details can be added by creating a lead entry.</p>
                                )}
                                {activeTab === 'Timeline' && (
                                    <div>
                                        <div className="mb-4">
                                            <textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a new note..." rows={2} className="w-full p-2 border rounded-md" />
                                            <button onClick={handleAddNote} className="mt-2 py-1 px-3 bg-blue-600 text-white font-semibold rounded-md text-sm hover:bg-blue-700">Add Note</button>
                                        </div>
                                        <div className="space-y-4">
                                            {selectedClientDetails.timeline.map((item, i) => (
                                                <div key={i} className="flex gap-3 text-sm">
                                                    <div className="text-center w-20 flex-shrink-0">
                                                        <p className="font-semibold">{item.date.toLocaleDateString()}</p>
                                                        <p className="text-xs text-gray-500">{item.date.toLocaleTimeString()}</p>
                                                    </div>
                                                    <div className="border-l-2 pl-3 flex-grow">
                                                        {item.type === 'Note' && <><p className="font-semibold">Note by {item.data.authorName || 'Agent'}</p><p className="text-gray-600">{item.data.notes}</p></>}
                                                        {item.type === 'Invoice' && <><p className="font-semibold">Invoice Created</p><p className="text-gray-600">Invoice #{item.data.id} for ${item.data.total.toFixed(2)}</p></>}
                                                        {item.type === 'Signature' && <><p className="font-semibold">Document Signed</p><p className="text-gray-600">{item.data.policyName}</p></>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {activeTab === 'Tasks' && (
                                     <div>
                                        <div className="mb-4 p-3 border rounded-md bg-gray-50 flex gap-2 items-end">
                                            <div className="flex-grow"><label className="text-xs">Task Title</label><input type="text" value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} placeholder="New task..." className="w-full p-1 border rounded-md" /></div>
                                            <div className="flex-grow"><label className="text-xs">Due Date</label><input type="date" value={newTask.dueDate} onChange={e => setNewTask({...newTask, dueDate: e.target.value})} className="w-full p-1 border rounded-md" /></div>
                                            <button onClick={handleAddTask} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-md text-sm hover:bg-blue-700">Add</button>
                                        </div>
                                        <div className="space-y-2">
                                            {selectedClientDetails.tasks.map(task => (
                                                <div key={task.id} className="p-2 border rounded flex justify-between items-center">
                                                    <div>
                                                        <p className={`${task.status === 'Completed' ? 'line-through text-gray-500' : ''}`}>{task.title}</p>
                                                        <p className="text-xs text-gray-500">Due: {task.dueDate}</p>
                                                    </div>
                                                    <select value={task.status} onChange={e => onUpdateTask({...task, status: e.target.value as Task['status']})} className="text-xs p-1 border rounded bg-white">
                                                        <option>To-Do</option><option>In Progress</option><option>Completed</option>
                                                    </select>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {activeTab === 'Documents' && (
                                     <div className="space-y-3">
                                        {selectedClientDetails.signatures.length > 0 && 
                                            <div>
                                                <h3 className="font-bold mb-2">Signed Agreements</h3>
                                                {selectedClientDetails.signatures.map(sig => <div key={sig.id} className="p-2 border rounded text-sm">{sig.policyName} on {new Date(sig.timestamp).toLocaleDateString()}</div>)}
                                            </div>
                                        }
                                        {selectedClientDetails.invoices.length > 0 && 
                                            <div>
                                                <h3 className="font-bold mb-2">Invoices</h3>
                                                {selectedClientDetails.invoices.map(inv => <div key={inv.id} className="p-2 border rounded text-sm">Invoice #{inv.id} for ${inv.total.toFixed(2)} on {inv.date}</div>)}
                                            </div>
                                        }
                                     </div>
                                )}
                            
                                </div>
                                {showNotesSidebar && (
                                    <div className="w-80 bg-gray-50 border-l p-4 flex flex-col">
                                        <h3 className="font-bold text-gray-800 mb-2">Persistent Notes</h3>
                                        <textarea 
                                            value={persistentNoteText}
                                            onChange={e => setPersistentNoteText(e.target.value)}
                                            className="flex-1 p-2 border rounded resize-none mb-4"
                                            placeholder="Add persistent notes here..."
                                        />
                                        <button onClick={handleSavePersistentNote} className="w-full bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700">Save Notes</button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-gray-600"><p>Select a client from the list to view their details.</p></div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default ClientManager;
