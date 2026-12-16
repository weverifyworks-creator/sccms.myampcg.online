import React, { useState, useEffect } from 'react';
import { X, Save, FileText, CheckCircle2, AlertCircle, Upload, MessageSquare, ShieldCheck, FileCheck2, Clock } from 'lucide-react';
import { AppState, User, ClientCmsRecord, ClientDocument, ComplianceBinItem } from '../types';

interface ClientCmsModalProps {
    client: User;
    onClose: () => void;
    state: AppState;
    updateState: (key: keyof AppState, value: any) => void;
    addNotification: (notification: {id: string; type: string; text: string}) => void;
}

export const ClientCmsModal: React.FC<ClientCmsModalProps> = ({ client, onClose, state, updateState, addNotification }) => {
    const [activeTab, setActiveTab] = useState<'certifications' | 'notes'>('certifications');
    const [cmsRecord, setCmsRecord] = useState<ClientCmsRecord | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const record = state.clientCmsRecords?.find(r => r.clientId === client.id);
        if (record) {
            setCmsRecord(record);
        } else {
            setCmsRecord({
                id: `cms-${Date.now()}`,
                clientId: client.id,
                clientName: client.name,
                programParticipationType: '',
                annualCertificationDate: new Date().toISOString().split('T')[0],
                notes: '',
                documents: [],
                status: 'Incomplete'
            });
        }
    }, [client.id, state.clientCmsRecords]);

    if (!cmsRecord) return null;

    const documentTypes = ['Application', 'Income', 'TIC', 'Residency', 'Disability Verification'];

    const handleUpload = (type: string) => {
        // Mock upload
        const newDoc: ClientDocument = {
            id: `doc-${Date.now()}`,
            type,
            fileUrl: '#',
            status: 'Pending',
            uploadDate: new Date().toISOString()
        };
        setCmsRecord({
            ...cmsRecord,
            documents: [...cmsRecord.documents.filter(d => d.type !== type), newDoc] // Replace if exists
        });
        addNotification({ id: `up-${Date.now()}`, type: 'success', text: `${type} document uploaded.` });
    };

    const handleSave = () => {
        setIsSaving(true);
        setTimeout(() => {
            const newRecords = [...(state.clientCmsRecords || [])];
            const idx = newRecords.findIndex(r => r.clientId === client.id);
            if (idx >= 0) {
                newRecords[idx] = cmsRecord;
            } else {
                newRecords.push(cmsRecord);
            }
            updateState('clientCmsRecords', newRecords);
            addNotification({ id: `save-${Date.now()}`, type: 'success', text: 'CMS record saved.' });
            setIsSaving(false);
            onClose();
        }, 500);
    };

    const allRequiredDocsUploaded = documentTypes.every(type => cmsRecord.documents.some(d => d.type === type));
    const allApproved = documentTypes.every(type => cmsRecord.documents.some(d => d.type === type && d.status === 'Approved'));

    // Automatically update status based on conditions
    let displayStatus = cmsRecord.status;
    if (displayStatus === 'Incomplete' && allRequiredDocsUploaded && !allApproved) {
        displayStatus = 'Incomplete'; // Stays incomplete until submitted to bin
    }

    const handleSubmitToBin = () => {
        const updatedRecord = { ...cmsRecord, status: 'Pending Review' as const };
        setCmsRecord(updatedRecord);
        
        // Push to compliance bin
        const binItem: ComplianceBinItem = {
            id: `bin-${Date.now()}`,
            clientName: client.name,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review',
            packetData: {
                type: 'Annual Certification CMS',
                programType: updatedRecord.programParticipationType,
                cmsRecordId: updatedRecord.id
            }
        };
        updateState('complianceBinItems', [binItem, ...(state.complianceBinItems || [])]);
        
        const newRecords = [...(state.clientCmsRecords || [])];
        const idx = newRecords.findIndex(r => r.clientId === client.id);
        if (idx >= 0) {
            newRecords[idx] = updatedRecord;
        } else {
            newRecords.push(updatedRecord);
        }
        updateState('clientCmsRecords', newRecords);
        
        addNotification({ id: `submit-${Date.now()}`, type: 'success', text: 'Submitted to Compliance Bin.' });
    };

    return (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                <header className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 relative overflow-hidden">
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-inner">
                            <ShieldCheck size={24} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-black text-slate-800 tracking-tight">{client.name}</h2>
                                {displayStatus === 'Incomplete' && (
                                    <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm"><AlertCircle size={12}/> Incomplete</span>
                                )}
                                {displayStatus === 'Pending Review' && (
                                    <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm"><Clock size={12}/> Pending</span>
                                )}
                                {displayStatus === 'Compliant/Eligible' && (
                                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm"><CheckCircle2 size={12}/> Compliant/Eligible</span>
                                )}
                            </div>
                            <p className="text-sm text-slate-500 font-medium">Client Management System (CMS) & Certification</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors relative z-10">
                        <X size={24} />
                    </button>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                </header>
                
                <div className="flex border-b border-slate-200 bg-slate-50/50">
                    <button 
                        onClick={() => setActiveTab('certifications')}
                        className={`px-6 py-4 text-sm font-bold flex items-center gap-2 transition-colors border-b-2 ${activeTab === 'certifications' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        <FileCheck2 size={18} /> Certifications & Documents
                    </button>
                    <button 
                        onClick={() => setActiveTab('notes')}
                        className={`px-6 py-4 text-sm font-bold flex items-center gap-2 transition-colors border-b-2 ${activeTab === 'notes' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        <MessageSquare size={18} /> CMS Notes
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
                    <div className="mb-8 grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Program Participation Type</label>
                            <select 
                                value={cmsRecord.programParticipationType}
                                onChange={(e) => setCmsRecord({...cmsRecord, programParticipationType: e.target.value})}
                                className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium shadow-sm transition-all hover:border-indigo-300"
                            >
                                <option value="">Select Program...</option>
                                <option value="LIHTC">LIHTC (Low Income Housing Tax Credit)</option>
                                <option value="HUD Section 8">HUD Section 8</option>
                                <option value="HOME">HOME Investment Partnerships</option>
                                <option value="HOPWA">HOPWA (Housing Opportunities for Persons With AIDS)</option>
                                <option value="Conventional">Conventional / Market Rate</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Annual Certification Date</label>
                            <input 
                                type="date" 
                                value={cmsRecord.annualCertificationDate}
                                onChange={(e) => setCmsRecord({...cmsRecord, annualCertificationDate: e.target.value})}
                                className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium shadow-sm transition-all hover:border-indigo-300"
                            />
                        </div>
                    </div>

                    {activeTab === 'certifications' && (
                        <div className="space-y-6">
                            <div className="flex justify-between items-end border-b border-slate-200 pb-2">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-800 tracking-tight">Required Documents</h3>
                                    <p className="text-sm text-slate-500">Upload all required documents to enable compliance submission.</p>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {documentTypes.map(docType => {
                                    const uploadedDoc = cmsRecord.documents.find(d => d.type === docType);
                                    
                                    return (
                                        <div key={docType} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-indigo-200 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-inner ${uploadedDoc ? (uploadedDoc.status === 'Approved' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600') : 'bg-slate-100 text-slate-400'}`}>
                                                    {uploadedDoc ? <FileCheck2 size={20} /> : <FileText size={20} />}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 text-sm">{docType}</p>
                                                    <p className="text-xs text-slate-500 font-medium">
                                                        {uploadedDoc ? `Uploaded • ${uploadedDoc.status}` : 'Missing'}
                                                    </p>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => handleUpload(docType)}
                                                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-sm flex items-center gap-2 ${uploadedDoc ? 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100'}`}
                                            >
                                                <Upload size={14} /> {uploadedDoc ? 'Update' : 'Upload'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {displayStatus === 'Incomplete' && allRequiredDocsUploaded && (
                                <div className="mt-8 bg-emerald-50 border border-emerald-200 p-6 rounded-2xl flex items-start gap-4">
                                    <CheckCircle2 className="text-emerald-600 shrink-0 mt-1" size={24} />
                                    <div>
                                        <h4 className="text-emerald-900 font-bold text-lg mb-1">Ready for Compliance Review</h4>
                                        <p className="text-emerald-700 text-sm mb-4">All required documents have been uploaded. You can now submit this CMS record to the Compliance BIN for official review.</p>
                                        <button 
                                            onClick={handleSubmitToBin}
                                            className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl shadow-md shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-2"
                                        >
                                            Submit to Compliance BIN
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'notes' && (
                        <div className="h-full flex flex-col">
                            <h3 className="text-lg font-bold text-slate-800 tracking-tight mb-4">CMS Notes & History</h3>
                            <textarea 
                                value={cmsRecord.notes}
                                onChange={(e) => setCmsRecord({...cmsRecord, notes: e.target.value})}
                                placeholder="Enter certification notes, client interactions, or internal compliance memos..."
                                className="w-full flex-1 min-h-[300px] p-5 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-slate-700 shadow-inner resize-none"
                            />
                        </div>
                    )}
                </div>

                <footer className="p-6 border-t border-slate-100 bg-white flex justify-between items-center relative z-10">
                    <p className="text-sm text-slate-500 font-medium">Changes auto-save partially. Click save to commit fully.</p>
                    <div className="flex gap-4">
                        <button 
                            onClick={onClose}
                            className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleSave}
                            disabled={isSaving}
                            className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            <Save size={18} />
                            {isSaving ? 'Saving...' : 'Save Record'}
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};
