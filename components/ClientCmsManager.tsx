import React, { useState } from 'react';
import { X, Search, User as UserIcon, ShieldCheck, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { AppState, User } from '../types';
import { ClientCmsModal } from './ClientCmsModal';

interface ClientCmsManagerProps {
    onClose: () => void;
    state: AppState;
    updateState: (key: keyof AppState, value: any) => void;
    addNotification: (notification: {id: string; type: string; text: string}) => void;
}

export const ClientCmsManager: React.FC<ClientCmsManagerProps> = ({ onClose, state, updateState, addNotification }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClient, setSelectedClient] = useState<User | null>(null);

    const clients = state.users?.filter(u => u.role === 'client') || [];
    
    const filteredClients = clients.filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getClientStatus = (clientId: number) => {
        const record = state.clientCmsRecords?.find(r => r.clientId === clientId);
        if (!record) return { label: 'Not Started', color: 'bg-slate-100 text-slate-600', icon: <UserIcon size={14}/> };
        
        switch (record.status) {
            case 'Compliant/Eligible':
                return { label: 'Compliant/Eligible', color: 'bg-emerald-100 text-emerald-700', icon: <CheckCircle2 size={14}/> };
            case 'Pending Review':
                return { label: 'Pending Review', color: 'bg-amber-100 text-amber-700', icon: <Clock size={14}/> };
            case 'Incomplete':
            default:
                return { label: 'Incomplete', color: 'bg-red-100 text-red-700', icon: <AlertCircle size={14}/> };
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-5xl h-[80vh] flex flex-col overflow-hidden shadow-2xl">
                <header className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 relative overflow-hidden">
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-inner">
                            <ShieldCheck size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Client Management System (CMS)</h2>
                            <p className="text-sm text-slate-500 font-medium">Manage annual certifications and compliance files</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors relative z-10">
                        <X size={24} />
                    </button>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                </header>

                <div className="p-6 border-b border-slate-100 bg-white">
                    <div className="relative max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search clients by name or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium shadow-inner"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto bg-slate-50/50 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredClients.map(client => {
                            const status = getClientStatus(client.id);
                            return (
                                <div key={client.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group flex flex-col">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="w-12 h-12 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-lg">
                                            {client.name.charAt(0)}
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm ${status.color}`}>
                                            {status.icon} {status.label}
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-800 mb-1">{client.name}</h3>
                                    <p className="text-sm text-slate-500 mb-6 flex-1 truncate">{client.email || 'No email provided'}</p>
                                    
                                    <button
                                        onClick={() => setSelectedClient(client)}
                                        className="w-full py-2.5 bg-indigo-50 text-indigo-700 font-bold rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors"
                                    >
                                        Open CMS Record
                                    </button>
                                </div>
                            );
                        })}
                        {filteredClients.length === 0 && (
                            <div className="col-span-full py-12 text-center text-slate-500 font-medium">
                                No clients found matching your search.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {selectedClient && (
                <ClientCmsModal
                    client={selectedClient}
                    onClose={() => setSelectedClient(null)}
                    state={state}
                    updateState={updateState}
                    addNotification={addNotification}
                />
            )}
        </div>
    );
};
