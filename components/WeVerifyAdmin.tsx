import React, { useState } from 'react';
import { X, Search, CheckCircle, XCircle, Clock, Shield, User, FileText, AlertTriangle, Filter } from 'lucide-react';

interface WeVerifyAdminProps {
    onClose: () => void;
}

interface VerificationRequest {
    id: string;
    name: string;
    type: 'Identity' | 'Document' | 'Background';
    status: 'Pending' | 'Approved' | 'Rejected';
    date: string;
    details: string;
}

const mockRequests: VerificationRequest[] = [
    { id: 'REQ-001', name: 'John Doe', type: 'Identity', status: 'Pending', date: '2026-03-28', details: 'Driver License Verification' },
    { id: 'REQ-002', name: 'Jane Smith', type: 'Document', status: 'Approved', date: '2026-03-27', details: 'Proof of Address' },
    { id: 'REQ-003', name: 'Robert Johnson', type: 'Background', status: 'Pending', date: '2026-03-28', details: 'Criminal Record Check' },
    { id: 'REQ-004', name: 'Emily Davis', type: 'Identity', status: 'Rejected', date: '2026-03-26', details: 'Passport Verification - Image Unclear' },
    { id: 'REQ-005', name: 'Michael Wilson', type: 'Document', status: 'Pending', date: '2026-03-29', details: 'Income Verification' },
];

const WeVerifyAdmin: React.FC<WeVerifyAdminProps> = ({ onClose }) => {
    const [requests, setRequests] = useState<VerificationRequest[]>(mockRequests);
    const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
    const [searchTerm, setSearchTerm] = useState('');

    const filteredRequests = requests.filter(req => {
        const matchesFilter = filter === 'All' || req.status === filter;
        const matchesSearch = req.name.toLowerCase().includes(searchTerm.toLowerCase()) || req.id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesFilter && matchesSearch;
    });

    const handleStatusChange = (id: string, newStatus: 'Approved' | 'Rejected') => {
        setRequests(requests.map(req => req.id === id ? { ...req, status: newStatus } : req));
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Approved': return <CheckCircle className="w-5 h-5 text-emerald-500" />;
            case 'Rejected': return <XCircle className="w-5 h-5 text-red-500" />;
            default: return <Clock className="w-5 h-5 text-amber-500" />;
        }
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'Identity': return <User className="w-4 h-4 text-indigo-400" />;
            case 'Document': return <FileText className="w-4 h-4 text-cyan-400" />;
            case 'Background': return <Shield className="w-4 h-4 text-purple-400" />;
            default: return <AlertTriangle className="w-4 h-4 text-slate-400" />;
        }
    };

    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                        <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">WeVerify Admin Mgmt System</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Verification & Compliance Dashboard</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <Search className="w-6 h-6 text-indigo-400" />
                        </div>
                        <div>
                            <p className="text-slate-400 text-sm">Total Requests</p>
                            <p className="text-2xl font-bold text-white">{requests.length}</p>
                        </div>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                            <Clock className="w-6 h-6 text-amber-400" />
                        </div>
                        <div>
                            <p className="text-slate-400 text-sm">Pending</p>
                            <p className="text-2xl font-bold text-white">{requests.filter(r => r.status === 'Pending').length}</p>
                        </div>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                            <CheckCircle className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                            <p className="text-slate-400 text-sm">Approved</p>
                            <p className="text-2xl font-bold text-white">{requests.filter(r => r.status === 'Approved').length}</p>
                        </div>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                            <XCircle className="w-6 h-6 text-red-400" />
                        </div>
                        <div>
                            <p className="text-slate-400 text-sm">Rejected</p>
                            <p className="text-2xl font-bold text-white">{requests.filter(r => r.status === 'Rejected').length}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                    <div className="p-4 border-b border-slate-700 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-800/50">
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input 
                                type="text" 
                                placeholder="Search requests..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500 transition-colors"
                            />
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Filter className="w-4 h-4 text-slate-400" />
                            <select 
                                value={filter} 
                                onChange={(e) => setFilter(e.target.value as any)}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                            >
                                <option value="All">All Statuses</option>
                                <option value="Pending">Pending</option>
                                <option value="Approved">Approved</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-900/50 border-b border-slate-700 text-xs uppercase tracking-wider text-slate-400">
                                    <th className="p-4 font-medium">Request ID</th>
                                    <th className="p-4 font-medium">Subject Name</th>
                                    <th className="p-4 font-medium">Type</th>
                                    <th className="p-4 font-medium">Details</th>
                                    <th className="p-4 font-medium">Date</th>
                                    <th className="p-4 font-medium">Status</th>
                                    <th className="p-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50">
                                {filteredRequests.length > 0 ? (
                                    filteredRequests.map((req) => (
                                        <tr key={req.id} className="hover:bg-slate-700/20 transition-colors">
                                            <td className="p-4 font-mono text-sm text-cyan-400">{req.id}</td>
                                            <td className="p-4 font-medium text-white">{req.name}</td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-2 text-sm text-slate-300">
                                                    {getTypeIcon(req.type)}
                                                    {req.type}
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-slate-400 max-w-xs truncate" title={req.details}>{req.details}</td>
                                            <td className="p-4 text-sm text-slate-400">{req.date}</td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                                                    {getStatusIcon(req.status)}
                                                    <span className={`text-sm font-medium ${
                                                        req.status === 'Approved' ? 'text-emerald-400' :
                                                        req.status === 'Rejected' ? 'text-red-400' : 'text-amber-400'
                                                    }`}>{req.status}</span>
                                                </div>
                                            </td>
                                            <td className="p-4 text-right">
                                                {req.status === 'Pending' ? (
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button 
                                                            onClick={() => handleStatusChange(req.id, 'Approved')}
                                                            className="p-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded transition-colors"
                                                            title="Approve"
                                                        >
                                                            <CheckCircle className="w-4 h-4" />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleStatusChange(req.id, 'Rejected')}
                                                            className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded transition-colors"
                                                            title="Reject"
                                                        >
                                                            <XCircle className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-500">Processed</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="p-8 text-center text-slate-500">
                                            No verification requests found matching your criteria.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeVerifyAdmin;
