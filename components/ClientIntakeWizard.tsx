import React, { useState } from 'react';
import { User, ComplianceBinItem } from '../types';
import { motion } from 'motion/react';
import { ClipboardCheck, User as UserIcon, Home, FileText, CheckCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api } from '../services/api';

interface ClientIntakeWizardProps {
    onClose: () => void;
    currentUser?: User; // Might be guest if opened via weblink
}

export const ClientIntakeWizard: React.FC<ClientIntakeWizardProps> = ({ onClose, currentUser }) => {
    const { state, setState } = useData();
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        applicantName: '',
        dob: '',
        ssn: '',
        phone: '',
        email: '',
        address: '',
        householdSize: 1,
        monthlyIncome: '',
        hivStatusVerified: false,
        consentGiven: false,
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleNext = () => setStep(s => s + 1);
    const handlePrev = () => setStep(s => Math.max(1, s - 1));

    const handleSubmit = async () => {
        setIsSubmitting(true);
        // Simulate network delay
        await new Promise(res => setTimeout(res, 1500));

        const newItem: ComplianceBinItem = {
            id: `HOPWA-${Date.now()}`,
            clientName: formData.applicantName,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review',
            packetData: {
                ...formData,
                documentType: 'HOPWA Client Intake',
                sourceUrl: 'https://www.ampcgfoundation.org/programs/docs/hopwa.pdf'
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

        setIsSubmitting(false);
        setIsSuccess(true);
    };

    if (isSuccess) {
        return (
            <div className="bg-white p-10 rounded-[2rem] shadow-2xl max-w-lg w-full text-center">
                <CheckCircle className="w-20 h-20 text-emerald-500 mx-auto mb-6" />
                <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">Application Submitted</h2>
                <p className="text-slate-500 mb-8 font-medium">Your DSHS HOPWA Enrollment Packet has been securely transmitted to the Compliance Bin for review.</p>
                <button onClick={onClose} className="px-8 py-4 bg-slate-900 text-white font-black uppercase tracking-widest text-sm rounded-2xl hover:bg-slate-800 transition-all">
                    Close Window
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <header className="bg-slate-950 p-6 flex justify-between items-center text-white shrink-0">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center">
                        <ClipboardCheck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black tracking-wide">DSHS HOPWA Enrollment</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-widest">Virtual Intake Interview Process</p>
                    </div>
                </div>
                {currentUser && (
                    <button onClick={onClose} className="text-slate-400 hover:text-white font-black text-2xl">&times;</button>
                )}
            </header>

            <div className="flex bg-slate-50 p-4 border-b border-slate-200">
                <div className={`flex-1 text-center text-xs font-bold uppercase tracking-widest ${step >= 1 ? 'text-indigo-600' : 'text-slate-400'}`}>1. Personal Info</div>
                <div className={`flex-1 text-center text-xs font-bold uppercase tracking-widest border-l border-slate-200 ${step >= 2 ? 'text-indigo-600' : 'text-slate-400'}`}>2. Household Info</div>
                <div className={`flex-1 text-center text-xs font-bold uppercase tracking-widest border-l border-slate-200 ${step >= 3 ? 'text-indigo-600' : 'text-slate-400'}`}>3. Verification</div>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
                {step === 1 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2"><UserIcon className="text-indigo-500" /> Applicant Details</h3>
                        <div className="grid grid-cols-2 gap-6">
                            <div className="col-span-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Full Legal Name</label>
                                <input type="text" value={formData.applicantName} onChange={e => setFormData({...formData, applicantName: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Date of Birth</label>
                                <input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">SSN (Last 4)</label>
                                <input type="text" maxLength={4} value={formData.ssn} onChange={e => setFormData({...formData, ssn: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Phone Number</label>
                                <input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Email Address</label>
                                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2"><Home className="text-indigo-500" /> Household & Income</h3>
                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Current Physical Address</label>
                                <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" rows={3}></textarea>
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Household Size</label>
                                    <input type="number" min="1" value={formData.householdSize} onChange={e => setFormData({...formData, householdSize: parseInt(e.target.value) || 1})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Monthly Income ($)</label>
                                    <input type="number" value={formData.monthlyIncome} onChange={e => setFormData({...formData, monthlyIncome: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none" />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h3 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2"><FileText className="text-indigo-500" /> Verification & Consent</h3>
                        
                        <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-2xl space-y-4">
                            <label className="flex items-start gap-4 cursor-pointer">
                                <input type="checkbox" checked={formData.hivStatusVerified} onChange={e => setFormData({...formData, hivStatusVerified: e.target.checked})} className="mt-1 w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                                <div>
                                    <span className="block font-bold text-slate-900">Medical Verification Ready</span>
                                    <span className="text-xs text-slate-500">I confirm that I have documentation of HIV/AIDS status from a qualified medical professional ready to provide upon request.</span>
                                </div>
                            </label>
                        </div>

                        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 mt-6">
                            <label className="flex items-start gap-4 cursor-pointer">
                                <input type="checkbox" checked={formData.consentGiven} onChange={e => setFormData({...formData, consentGiven: e.target.checked})} className="mt-1 w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
                                <div>
                                    <span className="block font-bold text-slate-900">Release of Information (ROI)</span>
                                    <span className="text-xs text-slate-500">I hereby authorize the release of my information to DSHS HOPWA administrators and their network of care providers for the sole purpose of evaluating my eligibility and providing housing assistance services. I certify all provided information is accurate and complete.</span>
                                </div>
                            </label>
                        </div>
                    </motion.div>
                )}
            </div>

            <footer className="p-6 border-t border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
                <button 
                    onClick={handlePrev} 
                    disabled={step === 1 || isSubmitting}
                    className="px-6 py-3 font-black text-xs uppercase tracking-widest text-slate-500 hover:text-slate-900 disabled:opacity-30 flex items-center gap-2"
                >
                    <ChevronLeft className="w-4 h-4" /> Back
                </button>
                
                {step < 3 ? (
                    <button 
                        onClick={handleNext} 
                        className="px-8 py-3 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-600/30 flex items-center gap-2"
                    >
                        Continue <ChevronRight className="w-4 h-4" />
                    </button>
                ) : (
                    <button 
                        onClick={handleSubmit} 
                        disabled={isSubmitting || !formData.hivStatusVerified || !formData.consentGiven}
                        className="px-8 py-3 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-600/30 flex items-center gap-2 disabled:opacity-50 disabled:shadow-none"
                    >
                        {isSubmitting ? 'Transmitting...' : 'Submit Final Application'} <CheckCircle className="w-4 h-4" />
                    </button>
                )}
            </footer>
        </div>
    );
};
