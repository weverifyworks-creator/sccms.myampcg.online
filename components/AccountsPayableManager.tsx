import React, { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { Bill } from '../types';

interface AccountsPayableManagerProps {
  onClose: () => void;
}

const statusStyles = {
    'Pending Approval': 'bg-amber-100 text-amber-700',
    'Approved': 'bg-blue-100 text-blue-700',
    'Paid': 'bg-emerald-100 text-emerald-700',
    'Rejected': 'bg-rose-100 text-rose-700',
};

const AccountsPayableManager: React.FC<AccountsPayableManagerProps> = ({ onClose }) => {
    const { state, updateBillStatus, currentUser } = useData();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<Bill['status'] | 'All'>('All');

    const isSupervisor = currentUser?.role === 'admin';

    const filteredBills = useMemo(() => {
        if (!state?.bills) return [];
        const term = searchTerm.toLowerCase();
        return state.bills.filter(b => {
            const matchesSearch = b.vendorName.toLowerCase().includes(term) || b.id.toLowerCase().includes(term);
            const matchesStatus = filterStatus === 'All' || b.status === filterStatus;
            return matchesSearch && matchesStatus;
        }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [state?.bills, searchTerm, filterStatus]);

    const stats = useMemo(() => {
        const bills = state?.bills || [];
        const pending = bills.filter(b => b.status === 'Pending Approval').reduce((s, b) => s + b.amount, 0);
        const approved = bills.filter(b => b.status === 'Approved').reduce((s, b) => s + b.amount, 0);
        const paid = bills.filter(b => b.status === 'Paid').reduce((s, b) => s + b.amount, 0);
        return { pending, approved, paid };
    }, [state?.bills]);

    const handleAction = (id: string, action: 'Approved' | 'Rejected' | 'Paid') => {
        if (!isSupervisor && action !== 'Paid') {
            alert("Unauthorized: Supervisor credentials required for approval actions.");
            return;
        }
        updateBillStatus(id, action);
    };

    const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

    return (
        <div className="bg-slate-50 rounded-[3rem] shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border-t-[12px] border-rose-600 animate-fade-in-fast relative">
            <header className="p-8 border-b flex justify-between items-center bg-white flex-shrink-0 z-10 shadow-sm">
                <div className="flex items-center gap-5">
                    <div className="bg-rose-600 text-white p-3 rounded-2xl font-black text-lg shadow-lg">PAYABLE</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Payable Ledger</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Operational & Client Expense Management</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-slate-300 hover:text-red-600 text-5xl font-thin leading-none transition-colors">&times;</button>
            </header>

            <div className="grid grid-cols-3 gap-px bg-slate-200 border-b">
                <div className="bg-white p-6 text-center">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Awaiting Approval</p>
                    <p className="text-2xl font-black text-amber-600">{money(stats.pending)}</p>
                </div>
                <div className="bg-white p-6 text-center">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Authorized Liabilities</p>
                    <p className="text-2xl font-black text-blue-600">{money(stats.approved)}</p>
                </div>
                <div className="bg-white p-6 text-center">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Settled This Period</p>
                    <p className="text-2xl font-black text-emerald-600">{money(stats.paid)}</p>
                </div>
            </div>

            <div className="p-4 border-b flex flex-col md:flex-row gap-4 bg-white">
                <div className="relative flex-1">
                    <input 
                        type="text" 
                        placeholder="Search by vendor or ID..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full p-3 pl-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                    {(['All', 'Pending Approval', 'Approved', 'Paid', 'Rejected'] as const).map(s => (
                        <button 
                            key={s} 
                            onClick={() => setFilterStatus(s)}
                            className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${filterStatus === s ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            {s === 'Pending Approval' ? 'Pending' : s}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {filteredBills.length > 0 ? (
                    <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-slate-50 border-b sticky top-0 z-10">
                            <tr className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                                <th className="p-6">Entity / Description</th>
                                <th className="p-6">Category</th>
                                <th className="p-6">Due Date</th>
                                <th className="p-6 text-right">Amount</th>
                                <th className="p-6 text-center">Status</th>
                                <th className="p-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredBills.map(bill => (
                                <tr key={bill.id} className="bg-white hover:bg-slate-50/50 transition-colors group">
                                    <td className="p-6">
                                        <p className="font-black text-slate-800 uppercase text-xs leading-none mb-1">{bill.vendorName}</p>
                                        <p className="text-[10px] text-slate-400 truncate max-w-xs">{bill.description || 'No description provided.'}</p>
                                        <p className="text-[8px] font-mono text-slate-300 mt-2">ID: {bill.id}</p>
                                    </td>
                                    <td className="p-6">
                                        <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md uppercase tracking-tighter">
                                            {state?.annualBudget?.categories.find(c => c.id === bill.category)?.name || bill.category}
                                        </span>
                                    </td>
                                    <td className="p-6">
                                        <p className={`text-xs font-bold ${new Date(bill.dueDate) < new Date() && bill.status !== 'Paid' ? 'text-rose-600' : 'text-slate-600'}`}>
                                            {new Date(bill.dueDate).toLocaleDateString()}
                                        </p>
                                    </td>
                                    <td className="p-6 text-right font-black text-slate-900 text-base">
                                        {money(bill.amount)}
                                    </td>
                                    <td className="p-6 text-center">
                                        <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${statusStyles[bill.status]}`}>
                                            {bill.status}
                                        </span>
                                    </td>
                                    <td className="p-6 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {bill.status === 'Pending Approval' && isSupervisor && (
                                                <>
                                                    <button onClick={() => handleAction(bill.id, 'Approved')} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md transition-all" title="Approve">✓</button>
                                                    <button onClick={() => handleAction(bill.id, 'Rejected')} className="p-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 shadow-md transition-all" title="Reject">✕</button>
                                                </>
                                            )}
                                            {bill.status === 'Approved' && (
                                                <button onClick={() => handleAction(bill.id, 'Paid')} className="py-2 px-4 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-black uppercase text-[9px] shadow-md transition-all">Settle Bill</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 grayscale py-40 select-none">
                        <span className="text-[120px] mb-6">🧾</span>
                        <p className="font-black uppercase tracking-[0.5em] text-sm">Ledger Empty</p>
                    </div>
                )}
            </div>

            <footer className="p-6 bg-slate-900 text-center flex-shrink-0">
                <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.5em]">
                    AUTHORIZED ACCOUNTS PAYABLE DISPATCH • v11.46 SECURE ENVIRONMENT
                </p>
            </footer>
        </div>
    );
};

export default AccountsPayableManager;