import React, { useState, useRef } from 'react';
import { User, AnnualBudget, VendorInvoice } from '../types';
import { blobToBase64 } from '../services/emailService';

interface VendorInvoiceFormProps {
  onClose: () => void;
  onSubmit?: (invoice: VendorInvoice) => void;
  budget: AnnualBudget;
  currentUser: User;
}

const VendorInvoiceForm: React.FC<VendorInvoiceFormProps> = ({ onClose, onSubmit, budget, currentUser }) => {
  const [vendorName, setVendorName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState(budget.categories[0].id);
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; content: string; type: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await blobToBase64(file);
      setAttachment({
        name: file.name,
        content: `data:${file.type};base64,${base64}`,
        type: file.type
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName || !amount || !dueDate) return;

    setIsSubmitting(true);
    const newInvoice: VendorInvoice = {
      id: `AP-${Date.now()}`,
      vendorName,
      amount: parseFloat(amount) || 0,
      dueDate,
      category,
      description,
      isUrgent,
      status: 'Pending',
      attachment: attachment || undefined,
      submittedBy: currentUser.name,
      submittedDate: new Date().toISOString()
    };

    setTimeout(() => {
        if (typeof onSubmit === 'function') {
            onSubmit(newInvoice);
        }
        setIsSubmitting(false);
    }, 800);
  };

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl p-10 w-full max-w-2xl border-t-[14px] border-slate-900 animate-fade-in-fast relative overflow-hidden max-h-[90vh] overflow-y-auto">
      <button onClick={onClose} className="absolute top-6 right-8 text-slate-300 hover:text-red-500 text-4xl font-light transition-colors">&times;</button>
      
      <header className="mb-8">
        <div className="flex items-center gap-4 mb-2">
            <div className="bg-slate-900 text-white p-2 rounded-xl text-xl">💸</div>
            <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Enter Vendor Invoice</h2>
        </div>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] ml-1">Accounts Payable & Budget Recognition</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Vendor / Payee Entity*</label>
                <input 
                    type="text" value={vendorName} onChange={e => setVendorName(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    placeholder="e.g. Dallas Office Supplies" required
                />
            </div>
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Amount Due (USD)*</label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">$</span>
                    <input 
                        type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)}
                        className="w-full pl-8 p-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                        placeholder="0.00" required
                    />
                </div>
            </div>
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Maturity / Due Date*</label>
                <input 
                    type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    required
                />
            </div>
        </div>

        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Fiscal Category</label>
            <select 
                value={category} onChange={e => setCategory(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none"
            >
                {budget.categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
        </div>

        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Payment Narrative</label>
            <textarea 
                value={description} onChange={e => setDescription(e.target.value)}
                rows={3} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
                placeholder="Details for reconciliation..."
            />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                <button 
                    type="button" onClick={() => fileInputRef.current?.click()}
                    className={`w-full py-4 px-6 rounded-2xl border-2 border-dashed transition-all flex items-center justify-center gap-3 ${attachment ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-bold' : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-indigo-400 hover:text-indigo-600'}`}
                >
                    {attachment ? '✅ Attachment Encrypted' : '📎 Upload Digital Bill (Optional)'}
                </button>
            </div>
            <button 
                type="button" onClick={() => setIsUrgent(!isUrgent)}
                className={`py-4 px-10 rounded-2xl font-black uppercase tracking-widest text-[10px] border-2 transition-all ${isUrgent ? 'bg-rose-50 border-rose-600 text-rose-600 shadow-lg animate-pulse' : 'bg-white border-slate-200 text-slate-400'}`}
            >
                {isUrgent ? '🚨 Urgent Dispatch' : 'Normal Priority'}
            </button>
        </div>

        <button 
            type="submit" disabled={isSubmitting}
            className="w-full py-6 bg-slate-900 text-white font-black rounded-3xl shadow-2xl hover:bg-black transition-all active:scale-95 disabled:bg-slate-300 uppercase tracking-[0.3em] text-xs"
        >
            {isSubmitting ? 'Synchronizing with Ledger...' : 'Commit Accounts Payable Object'}
        </button>
      </form>
    </div>
  );
};

export default VendorInvoiceForm;