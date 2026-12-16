import React, { useState } from 'react';
import { useData } from '../context/DataContext';

interface AirTalkLifelineModalProps {
  onClose: () => void;
}

const AirTalkLifelineModal: React.FC<AirTalkLifelineModalProps> = ({ onClose }) => {
    const { logLifelineEnrollment } = useData();
    const [step, setStep] = useState<'intake' | 'portal'>('intake');
    const [formData, setFormData] = useState({
        clientName: '',
        clientEmail: '',
        clientIdentifier: ''
    });

    const handleIntakeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientName || !formData.clientIdentifier) {
            alert("Mandatory Record: Client Name and Phone/Identifier are required to initiate enrollment.");
            return;
        }

        // Synchronize with enrollment ledger
        logLifelineEnrollment({
            clientName: formData.clientName,
            clientEmail: formData.clientEmail,
            clientIdentifier: formData.clientIdentifier
        });

        // Advance to enrollment portal
        setStep('portal');
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="bg-white rounded-[2.5rem] shadow-2xl w-full h-[85vh] max-w-6xl flex flex-col overflow-hidden border-t-[14px] border-orange-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
            <header className="p-6 border-b flex justify-between items-center bg-white flex-shrink-0 z-10 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="bg-orange-600 text-white p-3 rounded-2xl font-black text-xl shadow-lg shadow-orange-900/20">📱</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">Lifeline Enrollment</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1.5">Official AirTalk Wireless Partner Node v11.46</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {step === 'portal' && (
                        <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-orange-50 rounded-full border border-orange-100">
                            <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                            <span className="text-[9px] font-black text-orange-700 uppercase tracking-widest uppercase">Intake Synchronized</span>
                        </div>
                    )}
                    <button onClick={onClose} className="text-slate-300 hover:text-red-600 text-5xl font-thin transition-colors leading-none">&times;</button>
                </div>
            </header>
            
            <div className="flex-1 bg-slate-100 relative">
                {step === 'intake' ? (
                    <div className="h-full flex items-center justify-center p-8 bg-slate-50">
                        <div className="w-full max-w-lg bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-100 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
                            <div className="text-center mb-10">
                                <div className="w-16 h-16 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl shadow-inner border border-orange-100">📋</div>
                                <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Client Enrollment Detail</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">Prerequisite for Operational Dispatch</p>
                            </div>

                            <form onSubmit={handleIntakeSubmit} className="space-y-6">
                                <div>
                                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Full Legal Name*</label>
                                    <input 
                                        type="text" 
                                        name="clientName"
                                        value={formData.clientName} 
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-orange-500/10 transition-all"
                                        placeholder="Enter client's legal name"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Email Address</label>
                                    <input 
                                        type="email" 
                                        name="clientEmail"
                                        value={formData.clientEmail} 
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-orange-500/10 transition-all"
                                        placeholder="client@example.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Phone Number or Identifier*</label>
                                    <input 
                                        type="text" 
                                        name="clientIdentifier"
                                        value={formData.clientIdentifier} 
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-orange-500/10 transition-all"
                                        placeholder="e.g. 555-0123"
                                        required
                                    />
                                </div>

                                <button 
                                    type="submit" 
                                    className="w-full py-5 bg-orange-600 text-white font-black rounded-2xl shadow-xl shadow-orange-900/20 hover:bg-orange-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs mt-4"
                                >
                                    Log Client & Launch Portal
                                </button>
                            </form>
                        </div>
                    </div>
                ) : (
                    <iframe 
                        src="https://airtalkwireless.com/lifeline-enrollment"
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        title="Lifeline Enrollment"
                        className="block bg-white"
                        allow="camera; microphone; geolocation; clipboard-read; clipboard-write"
                    >
                        Loading Enrollment Portal…
                    </iframe>
                )}
            </div>
            
            <footer className="p-4 bg-slate-900 text-center flex-shrink-0">
                <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.5em]">
                    AUTHORIZED PARTNER DISPATCH • PROTECTED BY AMPCAP INFRASTRUCTURE • V.11.46
                </p>
            </footer>
        </div>
    );
};

export default AirTalkLifelineModal;