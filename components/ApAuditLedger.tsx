import React, { useMemo, useState } from 'react';
import { VendorInvoice, User, AnnualBudget } from '../types';

interface ApAuditLedgerProps {
  onClose: () => void;
  invoices: VendorInvoice[];
  onUpdateInvoices: (invoices: VendorInvoice[]) => void;
  isSupervisor: boolean;
  currentUser: User;
  budget: AnnualBudget;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ApAuditLedger: React.FC<ApAuditLedgerProps> = ({ onClose, invoices, onUpdateInvoices, isSupervisor, currentUser, budget }) => {
  const [filter, setFilter] = useState('all');
  const monthIdx = new Date().getMonth();

  const handleStatusChange = (id: string, newStatus: VendorInvoice['status']) => {
    onUpdateInvoices(invoices.map(inv => 
      inv.id === id ? { ...inv, status: newStatus, approvedBy: newStatus === 'Approved' ? currentUser.name : inv.approvedBy, approvedAt: newStatus === 'Approved' ? new Date().toISOString() : inv.approvedAt } : inv
    ));
  };

  const handleViewAttachment = (att: { name: string; content: string }) => {
      const win = window.open();
      if (win) {
          if (att.content.startsWith('data:image')) {
              win.document.write(`<img src="${att.content}" style="max-width:100%;" />`);
          } else {
              win.location.href = att.content;
          }
      }
  };

  const filteredInvoices = useMemo(() => {
    if (filter === 'all') return invoices;
    return invoices.filter(i => i.status === filter);
  }, [invoices, filter]);

  const categoryUsage = useMemo(() => {
    const usage: Record<string, number> = {};
    invoices.forEach(inv => {
        if (inv.status === 'Approved' || inv.status === 'Paid') {
            usage[inv.category] = (usage[inv.category] || 0) + inv.amount;
        }
    });
    return usage;
  }, [invoices]);

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-7xl h-[85vh] flex flex-col overflow-hidden border-t-[12px] border-slate-900 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b flex justify-between items-center bg-slate-50 flex-shrink-0">
        <div className="flex items-center gap-5">
            <div className="bg-slate-900 text-white p-3 rounded-2xl font-black text-lg shadow-lg">AP</div>
            <div>
                <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Accounting & Compliance</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Portal</p>
            </div>
        </div>
        <div className="flex gap-4">
            <div className="flex bg-white p-1 rounded-xl border border-slate-200">
                {['all', 'Pending', 'Approved', 'Paid'].map(f => (
                    <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>{f}</button>
                ))}
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-4xl font-light leading-none transition-colors">&times;</button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
          {/* Main Table */}
          <main className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-white">
              <table className="w-full text-sm text-left border-collapse">
                  <thead className="sticky top-0 bg-white shadow-sm z-10">
                      <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b">
                          <th className="p-4">Vendor / Description</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Due Date</th>
                          <th className="p-4 text-right">Amount</th>
                          <th className="p-4 text-center">Status</th>
                          <th className="p-4 text-right">Actions</th>
                      </tr>
                  </thead>
                  <tbody>
                      {filteredInvoices.map(inv => {
                          const cat = budget.categories.find(c => c.id === inv.category);
                          return (
                            <tr key={inv.id} className={`border-b hover:bg-slate-50 transition-colors ${inv.isUrgent && inv.status !== 'Paid' ? 'bg-rose-50/30' : ''}`}>
                                <td className="p-4">
                                    <div className="flex items-center gap-3">
                                        {inv.isUrgent && <span className="w-2 h-2 bg-rose-600 rounded-full animate-ping"></span>}
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="font-black text-slate-800 uppercase text-xs">{inv.vendorName}</p>
                                                {inv.attachment && (
                                                    <button 
                                                        onClick={() => handleViewAttachment(inv.attachment!)}
                                                        className="p-1 hover:bg-slate-100 rounded text-indigo-600" 
                                                        title="View Digital Bill"
                                                    >
                                                        📎
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-[10px] text-slate-400 truncate max-w-xs">{inv.description || 'No description provided'}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="p-4 text-[10px] font-bold text-indigo-600 uppercase tracking-tight">{cat?.name || 'Unassigned'}</td>
                                <td className="p-4 text-xs font-mono font-bold text-slate-600">{inv.dueDate}</td>
                                <td className="p-4 text-right font-black text-slate-900">{money(inv.amount)}</td>
                                <td className="p-4 text-center">
                                    <span className={`px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-widest
                                        ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : inv.status === 'Approved' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                                        {inv.status}
                                    </span>
                                </td>
                                <td className="p-4 text-right">
                                    {isSupervisor ? (
                                        <div className="flex justify-end gap-2">
                                            {inv.status === 'Pending' && (
                                                <>
                                                    <button onClick={() => handleStatusChange(inv.id, 'Approved')} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all">✓</button>
                                                    <button onClick={() => handleStatusChange(inv.id, 'Rejected')} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-600 hover:text-white transition-all">×</button>
                                                </>
                                            )}
                                            {inv.status === 'Approved' && (
                                                <button onClick={() => handleStatusChange(inv.id, 'Paid')} className="py-1 px-3 bg-slate-900 text-white rounded-lg text-[9px] font-black uppercase">Finalize Pay</button>
                                            )}
                                            {inv.status === 'Paid' && <span className="text-[9px] font-black text-emerald-600 uppercase">Settled</span>}
                                        </div>
                                    ) : (
                                        <span className="text-[9px] font-bold text-slate-300 uppercase italic">View Only</span>
                                    )}
                                </td>
                            </tr>
                          );
                      })}
                  </tbody>
              </table>
              {filteredInvoices.length === 0 && (
                  <div className="py-20 text-center opacity-20 grayscale flex flex-col items-center">
                    <span className="text-8xl mb-4">📉</span>
                    <p className="font-black uppercase tracking-[0.5em] text-sm text-slate-500">AP Ledger Clear</p>
                  </div>
              )}
          </main>

          {/* Variance Sidebar */}
          <aside className="w-80 bg-slate-50 border-l p-8 space-y-8 overflow-y-auto custom-scrollbar">
              <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 border-b pb-2">Category Variance Audit</h4>
                  <div className="space-y-6">
                      {budget.categories.map(cat => {
                          const limit = cat.monthlyAllocations[monthIdx] || 0;
                          const used = categoryUsage[cat.id] || 0;
                          const remaining = limit - used;
                          const percent = Math.round((used / limit) * 100);
                          
                          return (
                              <div key={cat.id} className="space-y-2">
                                  <div className="flex justify-between items-end">
                                      <span className="text-[10px] font-black text-slate-800 uppercase truncate max-w-[120px]">{cat.name}</span>
                                      <span className={`text-[10px] font-black ${remaining < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{money(remaining)}</span>
                                  </div>
                                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full transition-all duration-1000 ${percent > 90 ? 'bg-rose-600' : percent > 70 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                                        style={{ width: `${Math.min(100, percent)}%` }}
                                      />
                                  </div>
                                  <div className="flex justify-between text-[8px] font-bold text-slate-400 uppercase">
                                      <span>Used: {money(used)}</span>
                                      <span>{percent}%</span>
                                  </div>
                              </div>
                          )
                      })}
                  </div>
              </div>
          </aside>
      </div>

      <footer className="p-4 bg-slate-900 text-center flex-shrink-0">
          <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.5em]">
              CERTIFIED AP DISPATCH LEDGER • INTEGRATED WITH FISCAL STRATEGY FY2024 • v11.46
          </p>
      </footer>
    </div>
  );
};

export default ApAuditLedger;