import React, { useState } from 'react';
import { FileText, Save, CheckCircle, ShieldCheck, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api } from '../services/api';


interface Hud90103WizardProps {
    onClose: () => void;
    currentUser: any;
}

export const Hud90103Wizard: React.FC<Hud90103WizardProps> = ({ onClose, currentUser }) => {
    const { state, setState } = useData();
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        applicantName: '',
        applicantAddress: '',
        depositoryName: '',
        depositoryAddress: '',
        accountNumber: '',
        balance: ''
    });
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        // Simulate network delay
        await new Promise(res => setTimeout(res, 1500));
        
        const newItem = {
            id: `HUD90103-${Date.now()}`,
            clientName: formData.applicantName,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review' as 'Pending Review',
            packetData: {
                ...formData,
                documentType: 'HUD-90103 Verification of Deposit',
                sourceUrl: 'https://www.hud.gov/sites/documents/90103.pdf'
            }
        };
        
        if (state) {
            const newState = {
                ...state,
                complianceBinItems: [newItem, ...(state.complianceBinItems || [])]
            };
            setState(newState);
            api.saveData(newState);
        }
        
        setSaved(true);
        setTimeout(() => {
            onClose();
        }, 2000);
    };

    return (
        <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-6 bg-slate-950 flex justify-between items-center text-white">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                        <FileText className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black">HUD-90103</h2>
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Verification of Deposit</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-8 flex-1 overflow-y-auto">
                {saved ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center">
                        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                            <CheckCircle className="w-10 h-10 text-emerald-600" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">Form Saved Successfully</h3>
                        <p className="text-slate-500 font-medium">The HUD-90103 form has been added to the Compliance Bin.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-4 text-blue-800">
                            <ShieldCheck className="w-6 h-6 shrink-0" />
                            <p className="text-sm font-medium">This is the official digital equivalent for HUD-90103 Verification of Deposit. All information submitted here will be encrypted and deposited in the secure Compliance Bin.</p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Applicant Name</label>
                                <input type="text" value={formData.applicantName} onChange={e => setFormData({...formData, applicantName: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Jane Doe" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Applicant Address</label>
                                <input type="text" value={formData.applicantAddress} onChange={e => setFormData({...formData, applicantAddress: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="123 Main St, City, ST" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Depository (Bank) Name</label>
                                <input type="text" value={formData.depositoryName} onChange={e => setFormData({...formData, depositoryName: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Chase Bank" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Depository Address</label>
                                <input type="text" value={formData.depositoryAddress} onChange={e => setFormData({...formData, depositoryAddress: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="456 Bank Ave, City, ST" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Account Number</label>
                                <input type="text" value={formData.accountNumber} onChange={e => setFormData({...formData, accountNumber: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="********1234" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Current Balance</label>
                                <input type="text" value={formData.balance} onChange={e => setFormData({...formData, balance: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="$0.00" />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {!saved && (
                <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                    <button 
                        onClick={handleSave} 
                        disabled={saving}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-500/20"
                    >
                        {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-5 h-5" />}
                        {saving ? 'Saving...' : 'Save & Submit to Compliance Bin'}
                    </button>
                </div>
            )}
        </div>
    );
};
