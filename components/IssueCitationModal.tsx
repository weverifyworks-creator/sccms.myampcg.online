
import React, { useState } from 'react';
import { User, Citation } from '../types';

interface IssueCitationModalProps {
  onClose: () => void;
  users: User[];
  currentUser: User;
  onSubmit?: (citation: Citation) => void;
}

const IssueCitationModal: React.FC<IssueCitationModalProps> = ({ onClose, users, currentUser, onSubmit }) => {
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [category, setCategory] = useState<Citation['category']>('(Structual/Premise/.Maintenance ** Owner Responsibility)');
  const [severity, setSeverity] = useState<Citation['severity']>('Warning');
  const [description, setDescription] = useState('');
  const [handlingInstructions, setHandlingInstructions] = useState('');
  const [complianceWindow, setComplianceWindow] = useState('10');
  const [copyToCodeEnforcement, setCopyToCodeEnforcement] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !recipientName.trim() || !recipientAddress.trim() || !handlingInstructions.trim()) {
        alert("Legal Name, Address, Description, and Handling Instructions are mandatory.");
        return;
    }

    setIsSubmitting(true);
    const newCitation: Citation = {
        id: `CIT-${Date.now()}`,
        recipientName: recipientName.trim(),
        recipientAddress: recipientAddress.trim(),
        issuedByName: currentUser.name,
        timestamp: new Date().toISOString(),
        category,
        description: description.trim(),
        handlingInstructions: handlingInstructions.trim(),
        complianceWindow: parseInt(complianceWindow) || 10,
        severity,
        status: 'Open',
        copyToCodeEnforcement
    };

    setTimeout(() => {
        if (typeof onSubmit === 'function') {
            onSubmit(newCitation);
        }
        onClose();
    }, 1000);
  };

  return (
    <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-xl border-t-[12px] border-amber-500 animate-fade-in-fast relative overflow-hidden max-h-[90vh] overflow-y-auto">
      <button onClick={onClose} className="absolute top-4 right-4 text-slate-300 hover:text-red-500 text-4xl font-light">&times;</button>
      
      <header className="mb-8">
        <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Log/Issue Citation</h2>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Disciplinary & Regulatory Compliance Ledger</p>
      </header>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Recipient Legal Name*</label>
                <input 
                    type="text" 
                    value={recipientName} 
                    onChange={e => setRecipientName(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Full Name"
                    required
                />
            </div>
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Physical Location / Unit*</label>
                <input 
                    type="text" 
                    value={recipientAddress} 
                    onChange={e => setRecipientAddress(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Address Details"
                    required
                />
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Regulatory Category</label>
                <select 
                    value={category} 
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none text-xs"
                >
                    <option value="(Structual/Premise/.Maintenance ** Owner Responsibility)">(Structual/Premise/.Maintenance ** Owner Responsibility)</option>
                    <option value="(Structual, Premise /Maintenance ** Occupany Responsibility)">(Structual, Premise /Maintenance ** Occupany Responsibility)</option>
                    <option value="(HAP Compliance)">(HAP Compliance)</option>
                    <option value="(Other **)"> (Other **)</option>
                </select>
            </div>
            <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Severity Level</label>
                <select 
                    value={severity} 
                    onChange={e => setSeverity(e.target.value as any)}
                    className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none"
                >
                    <option>Warning</option>
                    <option>Violation</option>
                    <option>Final Notice</option>
                </select>
            </div>
        </div>

        <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Reason for Violation*</label>
            <textarea 
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                placeholder="Specific conduct or physical violation narrative..."
                required
            />
        </div>

        <div>
            <label className="block text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2">Handling / Correction Directives*</label>
            <textarea 
                value={handlingInstructions}
                onChange={e => setHandlingInstructions(e.target.value)}
                rows={3}
                className="w-full p-4 bg-indigo-50/30 border border-indigo-100 rounded-2xl font-medium text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                placeholder="Detailed instructions on how to resolve this violation..."
                required
            />
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Compliance Window (Calendar Days)</label>
            <div className="flex items-center gap-3">
                <input 
                    type="number" 
                    value={complianceWindow} 
                    onChange={e => setComplianceWindow(e.target.value)}
                    className="w-32 p-3 bg-white border border-slate-200 rounded-xl font-black text-xl text-slate-800 outline-none"
                />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Days to Resolve</span>
            </div>
        </div>

        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
            <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative w-6 h-6">
                    <input 
                        type="checkbox" 
                        checked={copyToCodeEnforcement} 
                        onChange={e => setCopyToCodeEnforcement(e.target.checked)}
                        className="peer sr-only"
                    />
                    <div className="w-6 h-6 bg-white border-2 border-slate-300 rounded-md transition-all peer-checked:bg-amber-600 peer-checked:border-amber-600 group-hover:border-amber-400"></div>
                    <span className="absolute inset-0 flex items-center justify-center text-white scale-0 transition-transform peer-checked:scale-100">✓</span>
                </div>
                <span className="text-[10px] font-black uppercase text-slate-700 tracking-widest leading-none">Relay details to Code Enforcement Authorities</span>
            </label>
        </div>

        <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full py-5 bg-amber-500 text-black font-black rounded-2xl shadow-xl hover:bg-amber-600 transition-all active:scale-95 disabled:bg-slate-300 uppercase tracking-[0.2em] text-xs"
        >
            {isSubmitting ? 'Sending Record...' : 'Execute Formal Citation'}
        </button>
      </form>
    </div>
  );
};

export default IssueCitationModal;
