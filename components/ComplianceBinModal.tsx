import React, { useState } from 'react';
import { X, FileText, CheckCircle, XCircle, Search, ClipboardList } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api } from '../services/api';
import { ComplianceBinItem } from '../types';
import { motion } from 'motion/react';
import { PrintableHopwa } from './PrintableHopwa';

interface ComplianceBinModalProps {
    onClose: () => void;
}

export const ComplianceBinModal: React.FC<ComplianceBinModalProps> = ({ onClose }) => {
    const { state, setState } = useData();
    const [selectedItem, setSelectedItem] = useState<ComplianceBinItem | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [showPrintableHopwa, setShowPrintableHopwa] = useState(false);

    const items = state?.complianceBinItems || [];
    const filteredItems = items.filter(item => 
        item.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        item.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    
    const updateStatus = (status: 'Approved' | 'Rejected') => {
        if (!selectedItem || !state) return;
        const updatedItem = { ...selectedItem, status };
        const newItems = items.map(i => i.id === updatedItem.id ? updatedItem : i);
        
        let newCmsRecords = state.clientCmsRecords || [];
        
        // If it's a CMS certification, update the CMS record
        if (selectedItem.packetData?.type === 'Annual Certification CMS' && selectedItem.packetData?.cmsRecordId) {
            newCmsRecords = newCmsRecords.map(r => {
                if (r.id === selectedItem.packetData.cmsRecordId) {
                    return { 
                        ...r, 
                        status: status === 'Approved' ? 'Compliant/Eligible' : 'Incomplete'
                    };
                }
                return r;
            });
        }
        
        const newState = {
            ...state,
            complianceBinItems: newItems,
            clientCmsRecords: newCmsRecords
        };
        
        setState(newState);
        api.saveData(newState);
        setSelectedItem(updatedItem);
    };


    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            <header className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <ClipboardList className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">Compliance Bin</h2>
                        <p className="text-xs text-slate-400 uppercase tracking-widest">Intake Application Review</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </header>

            <div className="flex flex-1 overflow-hidden">
                <div className="w-1/3 border-r border-slate-700 bg-slate-900/50 flex flex-col">
                    <div className="p-4 border-b border-slate-700">
                        <div className="relative">
                            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input 
                                type="text" 
                                placeholder="Search applications..." 
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {filteredItems.length === 0 ? (
                            <div className="p-8 text-center text-slate-500">
                                <p>No applications found.</p>
                            </div>
                        ) : (
                            filteredItems.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => setSelectedItem(item)}
                                    className={`w-full text-left p-4 border-b border-slate-800 hover:bg-slate-800 transition-colors ${selectedItem?.id === item.id ? 'bg-slate-800 border-l-4 border-l-emerald-500' : ''}`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <h4 className="font-bold text-white">{item.clientName}</h4>
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                            item.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400' :
                                            item.status === 'Rejected' ? 'bg-rose-500/10 text-rose-400' :
                                            'bg-amber-500/10 text-amber-400'
                                        }`}>
                                            {item.status}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 font-mono mb-1">{item.id}</div>
                                    <div className="text-xs text-slate-400 flex items-center gap-1">
                                        <FileText className="w-3 h-3" />
                                        {new Date(item.submissionDate).toLocaleString()}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
                
                <div className="flex-1 bg-slate-900 overflow-y-auto p-8">
                    {selectedItem ? (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto space-y-8">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-3xl font-black text-white">{selectedItem.clientName}</h3>
                                    <p className="text-slate-400 font-mono mt-1">{selectedItem.id}</p>
                                </div>
                                <div className={`text-sm font-black uppercase tracking-widest px-4 py-2 rounded-xl border ${
                                    selectedItem.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                                    selectedItem.status === 'Rejected' ? 'bg-rose-500/10 text-rose-400 border-rose-500/30' :
                                    'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                }`}>
                                    {selectedItem.status}
                                </div>
                            </div>
                            
                                                            
{selectedItem.packetData?.type === 'Annual Certification CMS' ? (
    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
        <div className="col-span-2">
            <h3 className="font-bold text-white mb-4 border-b border-slate-700 pb-2">Annual Certification Review</h3>
        </div>
        <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Program Type</label>
            <div className="font-bold text-indigo-400">{selectedItem.packetData.programType || 'N/A'}</div>
        </div>
        <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">CMS Record ID</label>
            <div className="font-mono text-white text-xs">{selectedItem.packetData.cmsRecordId || 'N/A'}</div>
        </div>
        <div className="col-span-2">
            <p className="text-sm text-slate-300">This client has submitted all required documents (Application, Income, TIC, Residency, Disability Verification) for their annual compliance check.</p>
        </div>
    </div>
) : selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? (

                                    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Depository Name</label>
                                            <div className="font-bold text-white">{selectedItem.packetData.depositoryName || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Account Number</label>
                                            <div className="font-mono text-white">***{selectedItem.packetData.accountNumber ? selectedItem.packetData.accountNumber.slice(-4) : 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Current Balance</label>
                                            <div className="font-medium text-emerald-400">{selectedItem.packetData.balance || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Applicant Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.applicantAddress || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Depository Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.depositoryAddress || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Source Form</label>
                                            <a href={selectedItem.packetData.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{selectedItem.packetData.sourceUrl}</a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">DOB</label>
                                            <div className="font-bold text-white">{selectedItem.packetData.dob || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">SSN</label>
                                            <div className="font-mono text-white">***-**-{selectedItem.packetData.ssn ? selectedItem.packetData.ssn.slice(-4) : 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Phone</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.phone || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Email</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.email || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.address || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Source Form</label>
                                            <a href="https://www.ampcgfoundation.org/programs/docs/hopwa.pdf" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">https://www.ampcgfoundation.org/programs/docs/hopwa.pdf</a>
                                        </div>
                                    </div>
                                )}

                            <div className="space-y-4 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                                <div className="flex items-center gap-3">
                                    {selectedItem.packetData.hivStatusVerified ? <CheckCircle className="text-emerald-400" /> : <XCircle className="text-rose-400" />}
                                    <span className="font-bold text-white">Medical Verification Confirmed</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    {selectedItem.packetData.consentGiven ? <CheckCircle className="text-emerald-400" /> : <XCircle className="text-rose-400" />}
                                    <span className="font-bold text-white">Release of Information Signed</span>
                                </div>
                            </div>

                            {selectedItem.status === 'Pending Review' && (
                                <div className="flex gap-4 pt-4 border-t border-slate-800">
                                    <button 
                                        onClick={() => updateStatus('Approved')}
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase tracking-widest py-4 rounded-xl transition-colors shadow-lg shadow-emerald-900/20"
                                    >
                                        Approve Intake
                                    </button>
                                    <button 
                                        onClick={() => updateStatus('Rejected')}
                                        className="flex-1 bg-rose-900/50 text-rose-400 border border-rose-500/30 hover:bg-rose-900 hover:text-white font-black text-sm uppercase tracking-widest py-4 rounded-xl transition-colors"
                                    >
                                        Reject
                                    </button>
                                </div>
                            )}

                            <div className="pt-4 border-t border-slate-800">
                                <button
                                    onClick={() => setShowPrintableHopwa(true)}
                                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm uppercase tracking-widest py-4 rounded-xl transition-colors shadow-lg flex items-center justify-center gap-2"
                                >
                                    <FileText className="w-5 h-5" /> View Generated PDF
                                </button>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500">
                            <ClipboardList className="w-16 h-16 mb-4 opacity-20" />
                            <p className="font-medium">Select an application from the bin to review.</p>
                        </div>
                    )}
                </div>
            </div>

            {showPrintableHopwa && selectedItem && (
                <PrintableHopwa 
                    item={selectedItem} 
                    onClose={() => setShowPrintableHopwa(false)} 
                />
            )}
        </div>
    );
};
