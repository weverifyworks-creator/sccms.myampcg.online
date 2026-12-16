import React, { useState } from 'react';
import { useData } from '../context/DataContext';

interface BillEntryFormProps {
  onClose: () => void;
}

const BillEntryForm: React.FC<BillEntryFormProps> = ({ onClose }) => {
  const { addBill, state } = useData();
  const [formData, setFormData] = useState({
    vendorName: '',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0],
    category: state?.annualBudget?.categories[0]?.id || '',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vendorName || !formData.amount || !formData.category) {
        alert("Please fill out all mandatory fields.");
        return;
    }
    
    setIsSubmitting(true);
    addBill({
      vendorName: formData.vendorName,
      amount: parseFloat(formData.amount) || 0,
      dueDate: formData.dueDate,
      category: formData.category,
      description: formData.description,
    });
    
    setTimeout(() => {
        setIsSubmitting(false);
        onClose();
    }, 800);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl p-10 w-full max-w-xl border-t-[12px] border-rose-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
      <button onClick={onClose} className="absolute top-6 right-8 text-slate-300 hover:text-red-500 text-4xl font-light transition-colors">&times;</button>
      
      <header className="mb-10">
        <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Register New Bill</h2>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1">Accounts Payable Intake Terminal</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Vendor / Entity Designation*</label>
            <input 
                name="vendorName"
                value={formData.vendorName}
                onChange={handleChange}
                placeholder="e.g. Acme Corp / Client Utility"
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-rose-500/10 transition-all"
                required
            />
        </div>

        <div className="grid grid-cols-2 gap-6">
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Amount Due (USD)*</label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400">$</span>
                    <input 
                        type="number"
                        step="0.01"
                        name="amount"
                        value={formData.amount}
                        onChange={handleChange}
                        className="w-full pl-8 p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-rose-500/10 transition-all"
                        placeholder="0.00"
                        required
                    />
                </div>
            </div>
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Due Date</label>
                <input 
                    type="date"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-rose-500/10 transition-all"
                />
            </div>
        </div>

        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Expense Category Allocation*</label>
            <select 
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-rose-500/10 transition-all appearance-none"
                required
            >
                {state?.annualBudget?.categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
            </select>
        </div>

        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Description / Internal Memo</label>
            <textarea 
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-700 outline-none focus:ring-4 focus:ring-rose-500/10 transition-all resize-none"
                placeholder="Specific context regarding this expenditure..."
            />
        </div>

        <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full py-5 bg-rose-600 text-white font-black rounded-2xl shadow-xl hover:bg-rose-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs disabled:bg-slate-300"
        >
            {isSubmitting ? 'Registering...' : 'Execute Bill Entry'}
        </button>
      </form>

      <footer className="mt-8 text-center">
          <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">
              * Bills registered here are automatically integrated into the fiscal variance audit.
          </p>
      </footer>
    </div>
  );
};

export default BillEntryForm;