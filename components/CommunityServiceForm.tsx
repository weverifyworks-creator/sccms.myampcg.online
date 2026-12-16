
import React, { useState } from 'react';
import { CommunityServiceFormData } from '../types';

interface CommunityServiceFormProps {
  onClose: () => void;
  onSubmit?: (data: CommunityServiceFormData) => void;
}

const initialData: CommunityServiceFormData = {
    volunteerName: '',
    volunteerEmail: '',
    volunteerAddress: '',
    recipientOrganization: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    totalHours: 0,
    supervisorName: '',
    supervisorTitle: 'Director of Operations',
    dutiesDescription: 'Routine administrative and community support tasks.',
    verificationPhone: '832.304.0123'
};

const CommunityServiceForm: React.FC<CommunityServiceFormProps> = ({ onClose, onSubmit }) => {
    const [formData, setFormData] = useState<CommunityServiceFormData>(initialData);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'totalHours' ? parseFloat(value) || 0 : value
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (typeof onSubmit === 'function') {
            onSubmit(formData);
        }
    };

    return (
        <div className="bg-slate-50 rounded-sm shadow-2xl w-full max-w-2xl h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-fade-in-fast">
            <header className="p-8 border-b bg-white flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-6">
                    <div className="bg-slate-900 text-white p-3 rounded-sm font-black text-xl tracking-tighter">CS-LE</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none">Community Service Ledger</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] mt-1.5">Authorized Verification Protocol</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-slate-300 hover:text-slate-900 text-5xl font-thin transition-colors leading-none">&times;</button>
            </header>

            <div className="flex-1 overflow-y-auto p-12 bg-white custom-scrollbar">
                <form onSubmit={handleSubmit} className="space-y-12 max-w-xl mx-auto">
                    <section className="space-y-8">
                        <div className="border-l-4 border-slate-900 pl-6 mb-8">
                            <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">Recipient Identity</h2>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Identification and Notification</p>
                        </div>
                        
                        <div className="space-y-6">
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Full Legal Name*</label>
                                <input name="volunteerName" value={formData.volunteerName} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Notification Email*</label>
                                <input type="email" name="volunteerEmail" value={formData.volunteerEmail} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Mailing Address</label>
                                <input name="volunteerAddress" value={formData.volunteerAddress} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" />
                            </div>
                        </div>
                    </section>

                    <section className="space-y-8 pt-8 border-t border-slate-100">
                        <div className="border-l-4 border-slate-900 pl-6 mb-8">
                            <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">Service Verification</h2>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Operational Data</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-x-12 gap-y-8">
                            <div className="col-span-2">
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Reporting Agency / Organization</label>
                                <input name="recipientOrganization" value={formData.recipientOrganization} onChange={handleChange} placeholder="e.g. Dallas Family Services" className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Period Start</label>
                                <input type="date" name="startDate" value={formData.startDate} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Period Conclusion</label>
                                <input type="date" name="endDate" value={formData.endDate} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Aggregate Hours*</label>
                                <input type="number" name="totalHours" value={formData.totalHours} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Verification Phone</label>
                                <input name="verificationPhone" value={formData.verificationPhone} onChange={handleChange} className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none" />
                            </div>
                        </div>
                    </section>
                </form>
            </div>

            <footer className="p-8 border-t bg-slate-100 flex justify-between items-center flex-shrink-0">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic">
                    Certified record generation module v11.46.
                </p>
                <div className="flex gap-4">
                    <button onClick={onClose} className="py-4 px-10 bg-white border border-slate-200 text-slate-600 font-black rounded-sm uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all">Cancel</button>
                    <button 
                        onClick={handleSubmit}
                        className="py-4 px-16 bg-slate-900 text-white font-black rounded-sm shadow-xl hover:bg-black active:scale-95 transition-all uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-3"
                    >
                        <span>✓</span> Finalize & Review Document
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default CommunityServiceForm;
