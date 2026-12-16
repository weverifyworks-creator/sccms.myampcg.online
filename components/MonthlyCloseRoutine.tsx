import React, { useState, useMemo, useEffect } from 'react';
import { AppState, User, MonthlyCloseReport, ManagedFile } from '../types';
import { generateFormSignature, blobToBase64 } from '../services/emailService';

interface MonthlyCloseRoutineProps {
  onClose: () => void;
  onSubmit?: (report: Omit<MonthlyCloseReport, 'id' | 'timestamp' | 'status'>, archiveFile: ManagedFile) => void;
  state: AppState;
  currentUser: User;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const compilationMessages = [
    "Synthesizing fiscal telemetry...",
    "Cross-referencing audit logs...",
    "Aggregating labor tenure data...",
    "Validating budget variance justifications...",
    "Synchronizing with regulatory ledgers...",
    "Compiling multi-module presentation report...",
    "Finalizing institutional dispatch..."
];

const PresentationPage: React.FC<{ children: React.ReactNode; pageNum: number; totalPages: number; title: string }> = ({ children, pageNum, totalPages, title }) => (
    <div className="presentation-page relative bg-white mx-auto overflow-hidden" style={{ width: '8.5in', height: '11in', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', color: '#000000', padding: '0.8in 0.8in 0.6in 0.8in', border: '1px solid #eee' }}>
        <div className="absolute left-0 top-0 bottom-0 w-2 bg-indigo-900/20"></div>
        <div className="relative z-10 mb-8 border-b-2 border-slate-100 pb-4 flex justify-between items-end">
            <div>
                <video 
                    src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                    autoPlay 
                    loop 
                    muted 
                    playsInline
                    className="h-10 grayscale mb-2 rounded" 
                />
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</h3>
            </div>
            <div className="text-right text-[8px] font-black text-slate-300 uppercase">Institutional Integrity Node v11.46</div>
        </div>
        <div className="relative z-10 flex-grow flex flex-col">
            {children}
        </div>
        <footer className="relative z-10 mt-auto pt-6 border-t border-slate-100 flex justify-between items-end text-[8px] font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex flex-col gap-0.5">
                <span>AMPCAP Institutional Accountability Dispatch</span>
                <span className="opacity-60 normal-case font-medium">Record ID: {Date.now().toString().slice(-12)}</span>
            </div>
            <div className="text-right">
                <span>Page {pageNum} of {totalPages}</span>
            </div>
        </footer>
    </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900 mb-6 border-b-4 border-slate-900 pb-2">{children}</h2>
);

const MonthlyCloseRoutine: React.FC<MonthlyCloseRoutineProps> = ({ onClose, onSubmit, state, currentUser }) => {
    const [phase, setPhase] = useState(1);
    const [showPinModal, setShowPinModal] = useState(false);
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState("");
    const [narrativeJustification, setNarrativeJustification] = useState("");
    const [isSystemUpdating, setIsSystemUpdating] = useState(false);
    const [updateTimeRemaining, setUpdateTimeRemaining] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [compilationIndex, setCompilationIndex] = useState(0);
    const systemDate = new Date(state.currentSystemDate + 'T12:00:00Z');
    const monthName = systemDate.toLocaleString('default', { month: 'long' });
    const monthIdx = systemDate.getUTCMonth();
    const year = systemDate.getUTCFullYear();

    const [expenditures, setExpenditures] = useState<Record<string, number>>({});
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [summary, setSummary] = useState('');

    const totalPages = 11;

    // RICH DATA GATHERING
    const fullAuditData = useMemo(() => {
        return {
            citations: state.citations,
            lihtcDocuments: state.lihtcDocuments,
            lifelineEnrollments: state.lifelineEnrollments,
            processedPayments: state.processedPayments,
            invoices: state.invoices,
            bills: state.bills,
            emails: [...state.sentEmails, ...state.inboxEmails],
            systemLogs: state.systemLogs.slice(0, 100),
            irCount: state.irReports.length,
            invoiceCount: state.invoices.length,
            billCount: state.bills.length,
            paymentTotal: state.processedPayments.reduce((s, p) => s + p.amount, 0),
            billTotal: state.bills.reduce((s, b) => (b.status === 'Approved' || b.status === 'Paid') ? s + b.amount : s, 0),
            interactionCount: state.quickLogs.length,
            tosSignatureCount: state.signatureRecords.length,
            taskCount: { 
                completed: state.tasks.filter(t => t.status === 'Completed').length,
                total: state.tasks.length 
            },
            complianceCount: state.lihtcDocuments.length,
            laborHours: state.timeClockEntries.reduce((s, e) => {
                if (e.isManualTenure && e.manualDuration) return s + e.manualDuration;
                if (e.timeOut) return s + ((new Date(e.timeOut).getTime() - new Date(e.timeIn).getTime()) / 3600000);
                return s;
            }, 0)
        };
    }, [state]);

    const budgetComparison = useMemo(() => {
        if (!state.annualBudget) return [];
        return state.annualBudget.categories.map(cat => {
            // Aggregate paid/approved bills for this category
            const billSum = state.bills
                .filter(b => b.category === cat.id && (b.status === 'Approved' || b.status === 'Paid'))
                .reduce((s, b) => s + b.amount, 0);

            return {
                category: cat.name,
                id: cat.id,
                budget: cat.monthlyAllocations[monthIdx] || 0,
                actual: (expenditures[cat.id] || 0) + billSum,
                billPortion: billSum
            };
        });
    }, [state.annualBudget, monthIdx, expenditures, state.bills]);

    const missingVarianceNotes = useMemo(() => {
        return budgetComparison.filter(c => c.actual > c.budget && (!notes[c.id] || notes[c.id].trim().length < 5)).length;
    }, [budgetComparison, notes]);

    const canSubmit = useMemo(() => {
        return missingVarianceNotes === 0 && summary.trim().length >= 20;
    }, [missingVarianceNotes, summary]);

    useEffect(() => {
        let interval: number;
        if (isSubmitting) {
            interval = window.setInterval(async () => {
                if (compilationIndex >= compilationMessages.length - 1) {
                    clearInterval(interval);
                    
                    // Final Submission Step: Generate PDF and dispatch
                    const { jsPDF } = (window as any).jspdf;
                    const html2canvas = (window as any).html2canvas;
                    const input = document.getElementById('compilation-render-area');
                    
                    if (input) {
                        try {
                            const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
                            const pages = input.querySelectorAll('.presentation-page');

                            for (let i = 0; i < pages.length; i++) {
                                if (i > 0) pdf.addPage();
                                const canvas = await html2canvas(pages[i] as HTMLElement, { 
                                    scale: 2, 
                                    useCORS: true, 
                                    backgroundColor: '#ffffff' 
                                });
                                const imgData = canvas.toDataURL('image/png');
                                pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
                            }
                            
                            const pdfBlob = pdf.output('blob');
                            const b64 = await blobToBase64(pdfBlob);
                            const mcrId = `MCR-${Date.now()}`;
                            
                            const archiveFile: ManagedFile = {
                                id: `file-${mcrId}`,
                                name: `Monthly-Close-${monthName}-${year}.pdf`,
                                type: 'application/pdf',
                                size: pdfBlob.size,
                                content: `data:application/pdf;base64,${b64}`,
                                parentId: null
                            };

                            const finalComparison = budgetComparison.map(c => ({
                                ...c,
                                notes: notes[c.id] || ''
                            }));

                            if (typeof onSubmit === 'function') {
                                onSubmit({
                                    month: monthName,
                                    year: year,
                                    submittedBy: currentUser.name,
                                    submittedByUserId: currentUser.id,
                                    budgetComparison: finalComparison,
                                    summary: summary,
                                    ...fullAuditData
                                }, archiveFile);
                            }

                        } catch (e) {
                            console.error("PDF generation failed during compilation", e);
                            alert("Document Engine Error: Compilation timeout.");
                            setIsSubmitting(false);
                            setCompilationIndex(0);
                        }
                    }
                    return;
                }
                setCompilationIndex(prev => prev + 1);
            }, 1500);
        }
        return () => clearInterval(interval);
    }, [isSubmitting, compilationIndex, budgetComparison, notes, summary, fullAuditData, monthName, year, currentUser, onSubmit]);

    useEffect(() => {
        let timer: any;
        if (isSystemUpdating && updateTimeRemaining > 0) {
            timer = setInterval(() => {
                setUpdateTimeRemaining(prev => prev - 1);
            }, 1000);
        } else if (isSystemUpdating && updateTimeRemaining === 0) {
            setIsSystemUpdating(false);
            setIsSubmitting(true);
        }
        return () => clearInterval(timer);
    }, [isSystemUpdating, updateTimeRemaining]);

    const handleSubmit = () => {
        if (!canSubmit) return;
        setShowPinModal(true);
        setPinInput('');
        setPinError('');
        setNarrativeJustification('');
    };

    const executeSubmission = async () => {
        if (!narrativeJustification || narrativeJustification.trim().length < 10) {
            setPinError('A narrative justification is mandatory for this action.');
            return;
        }
        if (currentUser.pin && pinInput !== currentUser.pin) {
            setPinError('Invalid Supervisor PIN.');
            return;
        }
        setShowPinModal(false);
        setPinInput('');
        setPinError('');
        
        setIsSubmitting(true);
        
    };

    const cancelSubmission = () => {
        setIsSystemUpdating(false);
        setUpdateTimeRemaining(0);
        alert("Attempted compilation has been canceled.");
    };

    if (isSubmitting) {
        return (
            <div className="bg-slate-900 fixed inset-0 z-[10000] flex flex-col items-center justify-center p-12 text-center overflow-hidden animate-fade-in-fast">
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.2)_0%,transparent_70%)]"></div>
                </div>

                {/* HIDDEN COMPILATION RENDER AREA */}
                <div id="compilation-render-area" className="fixed top-[-10000px] left-[-10000px]">
                    <PresentationPage pageNum={1} totalPages={totalPages} title="Cover Sheet">
                        <div className="flex-1 flex flex-col justify-center items-center text-center">
                            <video 
                                src="https://www.ampcgfoundation.pro/img/acgaanimation.mp4" 
                                autoPlay 
                                loop 
                                muted 
                                playsInline
                                className="h-32 w-auto mb-16 grayscale opacity-80 rounded-xl" 
                            />
                            <div className="space-y-4">
                                <h4 className="text-indigo-600 font-black uppercase tracking-[0.4em] text-xs">Comprehensive Institutional Report</h4>
                                <h1 className="text-7xl font-black text-slate-900 tracking-tighter leading-none uppercase">{monthName}<br/>{year}</h1>
                            </div>
                            <div className="mt-20 w-32 h-1 bg-slate-900"></div>
                            <div className="mt-20 space-y-2">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Submitted By</p>
                                <p className="text-xl font-bold text-slate-800">{currentUser.name}</p>
                                <p className="text-[9px] font-bold text-slate-500 font-mono mt-2">STATUS: PENDING SUPERVISOR REVIEW</p>
                            </div>
                        </div>
                    </PresentationPage>

                    <PresentationPage pageNum={2} totalPages={totalPages} title="Performance Matrix">
                        <SectionTitle>I. Institutional Performance Matrix</SectionTitle>
                        <div className="grid grid-cols-2 gap-px bg-slate-200 border-4 border-slate-900">
                            <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Total Invoiced Revenue</p><p className="text-5xl font-black text-emerald-600">{money(fullAuditData.paymentTotal || 0)}</p></div>
                            <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Aggregate Labor Hours</p><p className="text-5xl font-black text-indigo-700">{fullAuditData.laborHours?.toFixed(1) || '0.0'}h</p></div>
                            <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Compliance Documents</p><p className="text-5xl font-black text-slate-900">{fullAuditData.complianceCount || 0}</p></div>
                            <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Efficiency Rating</p><p className="text-5xl font-black text-slate-900">{Math.round((fullAuditData.taskCount?.completed / fullAuditData.taskCount?.total) * 100) || 0}%</p></div>
                        </div>
                    </PresentationPage>

                    <PresentationPage pageNum={3} totalPages={totalPages} title="Budget Strategy">
                        <SectionTitle>II. Fiscal Variance Analysis</SectionTitle>
                        <table className="w-full border-collapse border border-slate-900 text-xs">
                            <thead><tr className="bg-slate-900 text-white font-black uppercase"><th className="p-4 border border-slate-900 text-left">Category</th><th className="p-4 border border-slate-900 text-right">Allocation</th><th className="p-4 border border-slate-900 text-right">Actual</th><th className="p-4 border border-slate-900 text-right">Variance</th></tr></thead>
                            <tbody>
                                {budgetComparison.map((c, i) => (
                                    <tr key={i} className="border-b border-slate-200"><td className="p-4 font-black uppercase text-slate-900">{c.category}</td><td className="p-4 text-right text-slate-500">{money(c.budget)}</td><td className="p-4 text-right font-black text-slate-800">{money(c.actual)}</td><td className={`p-4 text-right font-black ${c.actual > c.budget ? 'text-rose-700' : 'text-emerald-700'}`}>{money(c.actual - c.budget)}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </PresentationPage>

                    <PresentationPage pageNum={4} totalPages={totalPages} title="Invoices Ledger">
                        <SectionTitle>III. Revenue Dispatch Detail</SectionTitle>
                        <table className="w-full border-collapse border border-slate-200 text-[10px]">
                            <thead><tr className="bg-slate-50 font-black uppercase"><th className="p-3 text-left">Client Name</th><th className="p-3 text-left">Reference</th><th className="p-3 text-right">Amount</th><th className="p-3 text-center">Status</th></tr></thead>
                            <tbody>
                                {fullAuditData.invoices?.slice(0, 20).map(inv => (
                                    <tr key={inv.id} className="border-b border-slate-100"><td className="p-3 font-bold uppercase">{inv.client}</td><td className="p-3 text-slate-400">#{inv.id}</td><td className="p-3 text-right font-black">{money(inv.total)}</td><td className="p-3 text-center uppercase font-bold text-[8px]">{inv.status}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </PresentationPage>

                    <PresentationPage pageNum={5} totalPages={totalPages} title="Processed Payments Ledger">
                        <SectionTitle>IV. Transaction Analysis</SectionTitle>
                        <table className="w-full border-collapse border border-slate-200 text-[10px]">
                            <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Timestamp</th><th className="p-3 text-left">Client Ref</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Processor</th></tr></thead>
                            <tbody>
                                {fullAuditData.processedPayments?.slice(0, 25).map(p => (
                                    <tr key={p.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{new Date(p.timestamp).toLocaleString()}</td><td className="p-3 font-bold uppercase">{p.clientRef}</td><td className="p-3 text-right font-black text-emerald-600">{money(p.amount)}</td><td className="p-3 text-right uppercase text-[9px]">{p.processedBy}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </PresentationPage>

                    <PresentationPage pageNum={6} totalPages={totalPages} title="Compliance Hub">
                         <SectionTitle>V. Regulatory Certifications</SectionTitle>
                        <table className="w-full border-collapse border border-slate-200 text-[10px]">
                            <thead><tr className="bg-slate-50 font-black uppercase"><th className="p-3 text-left">Effective</th><th className="p-3 text-left">Unit</th><th className="p-3 text-left">Type</th><th className="p-3 text-right">Status</th></tr></thead>
                            <tbody>
                                {fullAuditData.lihtcDocuments?.slice(0, 20).map(d => (
                                    <tr key={d.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{d.effectiveDate}</td><td className="p-3 font-bold">UNIT {d.unitId}</td><td className="p-3 uppercase">{d.documentType}</td><td className="p-3 text-right uppercase font-black text-indigo-600">{d.status}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </PresentationPage>

                    <PresentationPage pageNum={7} totalPages={totalPages} title="Summary & Certification">
                        <SectionTitle>X. Executive Narrative & Authentication</SectionTitle>
                        <section className="flex-1 bg-slate-50 p-10 rounded-[3rem] border border-slate-200 shadow-inner mb-12 relative">
                            <div className="relative z-10 text-slate-700 leading-[2] font-serif text-lg whitespace-pre-wrap italic">{summary}</div>
                        </section>
                        <div className="grid grid-cols-2 gap-16">
                            <div className="space-y-4"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Personnel Acknowledgment</p><div className="border-b-2 border-slate-900 h-12 flex items-end pb-2 italic text-slate-900 font-bold text-lg px-2">{currentUser.name}</div></div>
                            <div className="space-y-4"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Supervisor Authorization</p><div className="border-b-2 border-slate-900 h-12 flex items-end pb-2 italic text-slate-900 font-bold text-lg px-2">PENDING REVIEW</div></div>
                        </div>
                        <div className="mt-10 pt-10 border-t border-slate-100"><div dangerouslySetInnerHTML={{ __html: generateFormSignature(currentUser!) }} /></div>
                    </PresentationPage>
                </div>
                
                <div className="relative mb-20">
                    <div className="w-48 h-48 border-8 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-4xl">📚</span>
                    </div>
                </div>

                <div className="max-w-md space-y-6">
                    <h2 className="text-4xl font-black text-white uppercase tracking-tighter animate-pulse">Aggregating Monthly Ledger</h2>
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
                        <div 
                            className="h-full bg-indigo-600 transition-all duration-1000 ease-out"
                            style={{ width: `${((compilationIndex + 1) / compilationMessages.length) * 100}%` }}
                        ></div>
                    </div>
                    <div className="min-h-[40px] flex items-center justify-center">
                        <p className="text-indigo-400 font-black uppercase tracking-[0.4em] text-xs">
                            {compilationMessages[compilationIndex]}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-5xl border-t-[16px] border-indigo-600 h-[90vh] flex flex-col overflow-hidden animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
            <header className="p-8 border-b flex justify-between items-center bg-slate-50 flex-shrink-0 z-10 shadow-sm">
                <div className="flex items-center gap-5">
                    <div className="bg-indigo-600 text-white p-4 rounded-3xl font-black text-2xl shadow-xl shadow-indigo-200">CLOSE</div>
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Monthly Fiscal Reconciliation</h1>
                        <p className="text-[11px] text-indigo-600 font-bold uppercase tracking-[0.3em] mt-1">Period: {monthName} {year} • Institutional Audit Module</p>
                    </div>
                </div>
                <div className="flex items-center gap-8">
                    <div className="flex items-center gap-3">
                        {[1, 2, 3].map(s => (
                            <div key={s} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${phase === s ? 'bg-indigo-600 text-white shadow-lg scale-110' : phase > s ? 'bg-emerald-50 text-white' : 'bg-slate-200 text-slate-400'}`}>
                                {phase > s ? '✓' : s}
                            </div>
                        ))}
                    </div>
                    <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-all">&times;</button>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-slate-50/40">
                {phase === 1 && (
                    <div className="space-y-12 animate-fade-in-fast">
                        <div className="text-center">
                            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Phase I: Aggregate Data Audit</h2>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Initializing Scan of Modular Ledgers</p>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 shadow-sm text-center max-h-[90vh] overflow-y-auto">
                                <p className="text-4xl font-black text-indigo-600">{fullAuditData.invoiceCount}</p>
                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2">Invoices Found</p>
                            </div>
                            <div className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 shadow-sm text-center max-h-[90vh] overflow-y-auto">
                                <p className="text-4xl font-black text-indigo-600">{fullAuditData.billCount}</p>
                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2">Bills Processed</p>
                            </div>
                            <div className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 shadow-sm text-center max-h-[90vh] overflow-y-auto">
                                <p className="text-4xl font-black text-indigo-600">{fullAuditData.complianceCount}</p>
                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2">Certifications</p>
                            </div>
                            <div className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 shadow-sm text-center max-h-[90vh] overflow-y-auto">
                                <p className="text-4xl font-black text-indigo-600">{fullAuditData.citations.length}</p>
                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2">Active Citations</p>
                            </div>
                        </div>
                    </div>
                )}

                {phase === 2 && (
                    <div className="space-y-12 animate-fade-in-fast">
                        <div className="text-center">
                            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Phase II: Operational Disbursements</h2>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Approved bills are automatically included in actuals.</p>
                        </div>
                        <div className="bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 max-h-[90vh] overflow-y-auto">
                            {state.annualBudget?.categories.map(cat => {
                                const billSum = state.bills
                                    .filter(b => b.category === cat.id && (b.status === 'Approved' || b.status === 'Paid'))
                                    .reduce((s, b) => s + b.amount, 0);

                                return (
                                    <div key={cat.id} className="space-y-2 group">
                                        <div className="flex justify-between items-center px-2">
                                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest group-focus-within:text-indigo-600 transition-colors">{cat.name} Manual Adj.</label>
                                            {billSum > 0 && <span className="text-[8px] font-black bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">Bills: {money(billSum)}</span>}
                                        </div>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">$</span>
                                            <input 
                                                type="number"
                                                value={expenditures[cat.id] || ''}
                                                onChange={e => setExpenditures({...expenditures, [cat.id]: parseFloat(e.target.value) || 0})}
                                                className="w-full pl-8 p-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                                placeholder="0.00"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {phase === 3 && (
                    <div className="space-y-12 animate-fade-in-fast">
                        <div className="text-center">
                            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Phase III: Final Reconciliation Summary</h2>
                        </div>
                        <textarea 
                            value={summary}
                            onChange={e => setSummary(e.target.value)}
                            className="w-full min-h-[300px] p-8 bg-white border-2 border-slate-200 rounded-[2.5rem] font-medium text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 resize-none transition-all"
                            placeholder="Provide operational context, highlights, and anomalies encountered during this cycle. The report will automatically include detail sections for Invoices, Payments, Bills, Enrollments, and Citations..."
                        />
                    </div>
                )}
            </div>

            <footer className="p-8 border-t bg-white flex justify-between items-center gap-6 flex-shrink-0 z-10 shadow-inner">
                <button onClick={onClose} className="py-5 px-10 bg-slate-100 text-slate-600 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-200 active:scale-95 transition-all">Cancel</button>
                <div className="flex gap-4">
                    {phase > 1 && (
                        <button onClick={() => setPhase(phase - 1)} className="py-5 px-10 bg-white border-2 border-slate-100 text-slate-800 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-50 transition-all">Previous Phase</button>
                    )}
                    {phase < 3 ? (
                        <button onClick={() => setPhase(phase + 1)} className="py-5 px-16 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-black active:scale-95 transition-all uppercase tracking-widest text-xs">Proceed to Phase {phase + 1}</button>
                    ) : (
                        <button 
                            onClick={handleSubmit}
                            disabled={!canSubmit || isSubmitting}
                            className={`py-5 px-16 font-black rounded-2xl shadow-2xl transition-all uppercase tracking-[0.2em] text-sm flex items-center justify-center gap-3 ${canSubmit && !isSubmitting ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-indigo-900/30' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                        >
                           Finalize Modular Close
                        </button>
                    )}
                </div>
            </footer>
            {showPinModal && (
                <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[10005] animate-fade-in-fast p-4">
                    <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl border-4 border-slate-100 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-6 shadow-inner text-3xl">
                            🔒
                        </div>
                        <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-2">Temporal Authority Alert</h3>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-6">A narrative justification is mandatory for this action:</p>
                        <textarea
                            value={narrativeJustification}
                            onChange={(e) => { setNarrativeJustification(e.target.value); setPinError(''); }}
                            className="w-full text-sm p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none focus:border-rose-500 focus:bg-white transition-all mb-4 min-h-[100px] resize-none"
                            placeholder="Provide justification..."
                        />
                        <input 
                            type="password" 
                            value={pinInput}
                            onChange={(e) => { setPinInput(e.target.value); setPinError(''); }}
                            className="w-full text-center tracking-[1em] font-mono text-2xl p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none focus:border-rose-500 focus:bg-white transition-all mb-4"
                            placeholder="PIN"
                            maxLength={4}
                        />
                        {pinError && <p className="text-red-500 text-xs font-bold mb-4 uppercase tracking-wider animate-pulse">{pinError}</p>}
                        <div className="flex gap-4 w-full">
                            <button onClick={() => setShowPinModal(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black uppercase tracking-widest text-[10px] rounded-xl transition-all">Cancel</button>
                            <button onClick={executeSubmission} className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase tracking-widest text-[10px] rounded-xl shadow-lg shadow-rose-600/20 active:scale-95 transition-all">Authorize</button>
                        </div>
                    </div>
                </div>
            )}

            {isSystemUpdating && (
                <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex flex-col items-center justify-center z-[10006] animate-fade-in text-white p-8">
                    <video 
                        src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline 
                        className="w-full max-w-2xl rounded-[2rem] shadow-2xl mb-8 border-4 border-slate-800"
                    />
                    <h2 className="text-4xl font-black uppercase tracking-tighter mb-4 text-center">System Update in Progress</h2>
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-sm mb-8 text-center max-w-lg">
                        Compilation protocol activated. Core data integrity is being verified and backups are executing. Do not close this window.
                    </p>
                    <button onClick={cancelSubmission} className="py-3 px-8 bg-transparent hover:bg-white/10 text-slate-300 hover:text-white border-2 border-slate-700 hover:border-slate-500 rounded-xl font-bold uppercase tracking-widest text-xs transition-all">
                        Cancel System Update
                    </button>
                </div>
            )}
        </div>
    );
};

export default MonthlyCloseRoutine;