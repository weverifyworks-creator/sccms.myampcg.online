import React, { useState, useMemo } from 'react';
import { MonthlyCloseReport, ManagedFile } from '../types';
import { generateFormSignature, blobToBase64, wrapHtmlEmail, sendEmail } from '../services/emailService';
import { useData } from '../context/DataContext';

interface MonthlyCloseReportViewProps {
  report: MonthlyCloseReport;
  onClose: () => void;
  isSupervisor: boolean;
  onFinalize: (reportId: string) => void;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const PresentationPage: React.FC<{ children: React.ReactNode; pageNum: number; totalPages: number; title: string }> = ({ children, pageNum, totalPages, title }) => (
    <div className="presentation-page relative bg-white shadow-2xl mb-12 mx-auto overflow-hidden border border-slate-100" style={{ width: '8.5in', minHeight: '11in', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', color: '#000000', padding: '0.6in 0.6in 0.5in 0.6in' }}>
        <div className="absolute left-0 top-0 bottom-0 w-2 bg-indigo-900/10"></div>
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
        <footer className="relative z-10 mt-auto pt-4 border-t border-slate-100 flex justify-between items-end text-[8px] font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex flex-col gap-0.5">
                <span>AMPCAP Accountability Archive</span>
                <span className="opacity-60 normal-case font-medium">Verified Period Record</span>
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

const MonthlyCloseReportView: React.FC<MonthlyCloseReportViewProps> = ({ report, onClose, isSupervisor, onFinalize }) => {
    const { state, setState, logAction, currentUser } = useData();
    const [isProcessing, setIsProcessing] = useState(false);
    const [isDispatching, setIsDispatching] = useState(false);

    const handleApproveAndFile = async () => {
        if (!window.confirm("CONFIRM APPROVAL: This will certify this modular report and RESET operational ledgers for the new period. Proceed?")) return;
        setIsProcessing(true);
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('monthly-close-presentation-area');
        if (input) {
            try {
                const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
                const pages = input.querySelectorAll('.presentation-page');
                for (let i = 0; i < pages.length; i++) {
                    if (i > 0) pdf.addPage();
                    const canvas = await html2canvas(pages[i] as HTMLElement, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
                    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 8.5, 11);
                }
                const pdfBlob = pdf.output('blob');
                const b64 = await blobToBase64(pdfBlob);
                const file: ManagedFile = {
                    id: `mcr-full-${report.id}`,
                    name: `Certified-Institutional-Audit-${report.month}-${report.year}.pdf`,
                    type: 'application/pdf',
                    size: pdfBlob.size,
                    content: `data:application/pdf;base64,${b64}`,
                    parentId: null
                };
                
                setState(prev => {
                    if (!prev) return null;
                    return {
                        ...prev,
                        managedFiles: [file, ...prev.managedFiles],
                        invoices: [], workLogs: [], quickLogs: [], callLogs: [], processedPayments: [], lifelineEnrollments: [],
                        monthlyCloseReports: prev.monthlyCloseReports.map(r => r.id === report.id ? { ...r, status: 'Completed', fileId: file.id, reviewedBy: currentUser!.name, reviewedAt: new Date().toISOString() } : r)
                    };
                });
                logAction('Management', `Institutional Monthly Close for ${report.month} APPROVED.`);
                onClose();
            } catch (e) { console.error(e); }
        }
        setIsProcessing(false);
    };

    const handleManualDispatch = async () => {
        const target = prompt("Enter recipient email address for report dispatch:", "helpdesk@myampcg.online");
        if (!target) return;

        setIsDispatching(true);
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('monthly-close-presentation-area');
        
        if (input && state?.emailServiceEndpoint) {
            try {
                const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
                const pages = input.querySelectorAll('.presentation-page');
                for (let i = 0; i < pages.length; i++) {
                    if (i > 0) pdf.addPage();
                    const canvas = await html2canvas(pages[i] as HTMLElement, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
                    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 8.5, 11);
                }
                const pdfBlob = pdf.output('blob');
                const b64 = await blobToBase64(pdfBlob);
                
                const subject = `MANUAL DISPATCH: Monthly Close Out Report - ${report.month} ${report.year}`;
                const htmlContent = `
                    <div style="border-left: 8px solid #1e1b4b; padding-left: 20px;">
                        <h2 style="color: #1e1b4b; text-transform: uppercase;">Manual Audit Dispatch</h2>
                        <p><strong>Period:</strong> ${report.month} ${report.year}</p>
                        <p><strong>Approved/Dispatched By:</strong> ${currentUser?.name}</p>
                        <p style="background: #f8fafc; padding: 15px; border: 1px solid #e2e8f0; font-style: italic;">
                            ${report.summary}
                        </p>
                        <p style="font-size: 11px; color: #64748b;">Dispatched via Secure Supervisor Terminal v11.46.</p>
                    </div>
                `;

                await sendEmail(state.emailServiceEndpoint, {
                    to: target,
                    subject,
                    body: `Monthly Close Out for ${report.month} ${report.year} manually dispatched by ${currentUser?.name}.`,
                    htmlBody: wrapHtmlEmail(htmlContent, currentUser!),
                    attachment: {
                        filename: `Manual-Dispatch-${report.month}-${report.year}.pdf`,
                        content: b64,
                        mimeType: 'application/pdf'
                    }
                });
                alert("Report successfully dispatched to " + target);
            } catch (e) {
                console.error(e);
                alert("Dispatch failed.");
            }
        }
        setIsDispatching(false);
    };

    const totalPages = 11;

    return (
        <div className="bg-slate-500/20 backdrop-blur-sm fixed inset-0 z-[5000] flex flex-col items-center justify-center p-4 animate-fade-in-fast">
            <div className="bg-white rounded-[3rem] shadow-[0_50px_100px_rgba(0,0,0,0.4)] w-full max-w-6xl h-[95vh] flex flex-col overflow-hidden border-t-[12px] border-indigo-600 relative max-h-[90vh] overflow-y-auto">
                
                <header className="p-6 border-b bg-white flex justify-between items-center flex-shrink-0 z-20 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="bg-indigo-600 text-white p-3 rounded-2xl font-black text-lg">MCR</div>
                        <div><h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">Modular Institutional Review</h2><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Status: {report.status}</p></div>
                    </div>
                    <div className="flex gap-4">
                        {isSupervisor && (
                             <button onClick={handleManualDispatch} disabled={isDispatching} className="py-4 px-8 bg-slate-800 text-white font-black rounded-2xl shadow-xl hover:bg-black active:scale-95 transition-all uppercase tracking-widest text-xs flex items-center gap-2">
                                <span>📧</span> {isDispatching ? 'Dispatching...' : 'Re-Dispatch'}
                            </button>
                        )}
                        {isSupervisor && report.status === 'Pending Review' && (
                            <button onClick={handleApproveAndFile} disabled={isProcessing} className="py-4 px-12 bg-emerald-600 text-white font-black rounded-2xl shadow-xl hover:bg-emerald-700 active:scale-95 transition-all uppercase tracking-widest text-xs flex items-center gap-3">
                                {isProcessing ? 'Processing Reset...' : 'Approve & Reset Environment'}
                            </button>
                        )}
                        <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-colors">&times;</button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto bg-slate-300 p-12 custom-scrollbar">
                    <div id="monthly-close-presentation-area" className="flex flex-col items-center">
                        
                        {/* COVER PAGE */}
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
                                    <h4 className="text-indigo-600 font-black uppercase tracking-[0.4em] text-xs">Institutional Modular Reconciliation</h4>
                                    <h1 className="text-7xl font-black text-slate-900 tracking-tighter leading-none uppercase">{report.month}<br/>{report.year}</h1>
                                </div>
                                <div className="mt-20 w-32 h-1 bg-slate-900"></div>
                                <p className="mt-20 text-[10px] font-black uppercase text-slate-400 tracking-widest">Submitted By</p>
                                <p className="text-xl font-bold text-slate-800">{report.submittedBy}</p>
                            </div>
                        </PresentationPage>

                        {/* DASHBOARD PAGE */}
                        <PresentationPage pageNum={2} totalPages={totalPages} title="Operational Metrics Dashboard">
                            <SectionTitle>I. Institutional Performance Matrix</SectionTitle>
                            <div className="grid grid-cols-2 gap-px bg-slate-200 border-4 border-slate-900 shadow-xl">
                                <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Total Invoiced Revenue</p><p className="text-5xl font-black text-emerald-600">{money(report.paymentTotal || 0)}</p></div>
                                <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Aggregate Labor Hours</p><p className="text-5xl font-black text-indigo-700">{report.laborHours?.toFixed(1) || '0.0'}h</p></div>
                                <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Compliance Documents</p><p className="text-5xl font-black text-slate-900">{report.complianceCount || 0}</p></div>
                                <div className="bg-white p-10"><p className="text-[9px] font-black uppercase text-slate-400 mb-2">Efficiency Rating</p><p className="text-5xl font-black text-slate-900">{Math.round((report.taskCount?.completed / report.taskCount?.total) * 100) || 0}%</p></div>
                            </div>
                        </PresentationPage>

                        {/* BUDGET STRATEGY */}
                        <PresentationPage pageNum={3} totalPages={totalPages} title="Budget Strategy Analysis">
                            <SectionTitle>II. Fiscal Variance Analysis</SectionTitle>
                            <table className="w-full border-collapse border border-slate-900 text-xs shadow-lg">
                                <thead><tr className="bg-slate-900 text-white font-black uppercase tracking-widest"><th className="p-4 border border-slate-900 text-left">Category</th><th className="p-4 border border-slate-900 text-right">Allocation</th><th className="p-4 border border-slate-900 text-right">Actual</th><th className="p-4 border border-slate-900 text-right">Variance</th></tr></thead>
                                <tbody>
                                    {report.budgetComparison.map((c, i) => {
                                        const diff = c.actual - c.budget;
                                        return (
                                            <React.Fragment key={i}>
                                                <tr className={`${diff > 0 ? 'bg-rose-50' : 'bg-white'} border-b border-slate-200`}><td className="p-4 font-black uppercase text-slate-900">{c.category}</td><td className="p-4 text-right text-slate-500">{money(c.budget)}</td><td className="p-4 text-right font-black text-slate-800">{money(c.actual)}</td><td className={`p-4 text-right font-black ${diff > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{diff > 0 ? '+' : ''}{money(diff)}</td></tr>
                                                {c.notes && <tr><td colSpan={4} className="p-4 bg-slate-50 italic text-[10px] text-slate-600 leading-relaxed border-b border-slate-200"><strong className="text-indigo-900 uppercase mr-2">Justification:</strong> {c.notes}</td></tr>}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* REVENUE LEDGER */}
                        <PresentationPage pageNum={4} totalPages={totalPages} title="Invoice Clients Report">
                            <SectionTitle>III. Revenue Dispatch Detail</SectionTitle>
                            <table className="w-full border-collapse border border-slate-200 text-[10px]">
                                <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Client Name</th><th className="p-3 text-left">Reference</th><th className="p-3 text-right">Amount</th><th className="p-3 text-center">Status</th></tr></thead>
                                <tbody>
                                    {report.invoices?.map(inv => (
                                        <tr key={inv.id} className="border-b border-slate-100"><td className="p-3 font-bold uppercase">{inv.client}</td><td className="p-3 text-slate-400">#{inv.id}</td><td className="p-3 text-right font-black">{money(inv.total)}</td><td className="p-3 text-center uppercase font-bold text-[8px]">{inv.status}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* PAYMENTS LEDGER */}
                        <PresentationPage pageNum={5} totalPages={totalPages} title="Processed Payments Ledger">
                            <SectionTitle>IV. Transaction Analysis</SectionTitle>
                            <table className="w-full border-collapse border border-slate-200 text-[10px]">
                                <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Timestamp</th><th className="p-3 text-left">Client Ref</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Processor</th></tr></thead>
                                <tbody>
                                    {report.processedPayments?.map(p => (
                                        <tr key={p.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{new Date(p.timestamp).toLocaleString()}</td><td className="p-3 font-bold uppercase">{p.clientRef}</td><td className="p-3 text-right font-black text-emerald-600">{money(p.amount)}</td><td className="p-3 text-right uppercase text-[9px]">{p.processedBy}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* LIFELINE REPORT */}
                        <PresentationPage pageNum={6} totalPages={totalPages} title="Lifeline Enrollment History">
                            <SectionTitle>V. Partner Node Dispatch (Lifeline)</SectionTitle>
                            <table className="w-full border-collapse border border-slate-200 text-[10px]">
                                <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Date</th><th className="p-3 text-left">Client Legal Name</th><th className="p-3 text-left">Identifier</th><th className="p-3 text-right">Agent</th></tr></thead>
                                <tbody>
                                    {report.lifelineEnrollments?.map(e => (
                                        <tr key={e.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{new Date(e.timestamp).toLocaleDateString()}</td><td className="p-3 font-bold uppercase">{e.clientName}</td><td className="p-3 font-mono">{e.clientIdentifier}</td><td className="p-3 text-right uppercase text-[9px]">{e.agentName}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* COMPLIANCE REPORT */}
                        <PresentationPage pageNum={7} totalPages={totalPages} title="Compliance Certification Audit">
                            <SectionTitle>VI. Regulatory Certifications</SectionTitle>
                            <table className="w-full border-collapse border border-slate-200 text-[10px]">
                                <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Effective</th><th className="p-3 text-left">Unit</th><th className="p-3 text-left">Document Type</th><th className="p-3 text-right">Status</th></tr></thead>
                                <tbody>
                                    {report.lihtcDocuments?.map(d => (
                                        <tr key={d.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{d.effectiveDate}</td><td className="p-3 font-bold">UNIT {d.unitId}</td><td className="p-3 uppercase">{d.documentType}</td><td className="p-3 text-right uppercase font-black text-indigo-600">{d.status}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* CITATION LEDGER */}
                        <PresentationPage pageNum={8} totalPages={totalPages} title="Citation & Disciplinary Ledger">
                            <SectionTitle>VII. Conduct Verification Ledger</SectionTitle>
                            <table className="w-full border-collapse border border-slate-200 text-[10px]">
                                <thead><tr className="bg-slate-50 font-black uppercase tracking-widest"><th className="p-3 text-left">Issued</th><th className="p-3 text-left">Recipient</th><th className="p-3 text-left">Severity</th><th className="p-3 text-right">Status</th></tr></thead>
                                <tbody>
                                    {report.citations?.map(c => (
                                        <tr key={c.id} className="border-b border-slate-100"><td className="p-3 text-slate-400">{new Date(c.timestamp).toLocaleDateString()}</td><td className="p-3 font-bold uppercase">{c.recipientName}</td><td className="p-3 text-rose-600 font-black uppercase">{c.severity}</td><td className="p-3 text-right uppercase font-bold">{c.status}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* TRAFFIC REPORT */}
                        <PresentationPage pageNum={9} totalPages={totalPages} title="Traffic & Communication Metrics">
                            <SectionTitle>VIII. Correspondence Dispatch Report</SectionTitle>
                            <div className="grid grid-cols-2 gap-8 mb-10">
                                <div className="p-6 bg-slate-50 border rounded-2xl text-center"><p className="text-[10px] font-black uppercase text-slate-400">Monthly Email Volume</p><p className="text-4xl font-black text-indigo-700">{report.emails?.length || 0}</p></div>
                                <div className="p-6 bg-slate-50 border rounded-2xl text-center"><p className="text-[10px] font-black uppercase text-slate-400">Interaction Quick Logs</p><p className="text-4xl font-black text-indigo-700">{report.interactionCount}</p></div>
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">High-Value Document Dispatch History</p>
                            <table className="w-full border-collapse border border-slate-200 text-[9px]">
                                <thead><tr className="bg-slate-900 text-white uppercase"><th className="p-2 text-left">Recipient</th><th className="p-2 text-left">Subject</th><th className="p-2 text-right">Timestamp</th></tr></thead>
                                <tbody>
                                    {report.emails?.slice(0, 15).map(e => (
                                        <tr key={e.id} className="border-b border-slate-100"><td className="p-2 font-bold truncate max-w-[150px]">{e.to}</td><td className="p-2 italic truncate max-w-[250px]">{e.subject}</td><td className="p-2 text-right text-slate-400">{new Date(e.timestamp).toLocaleString()}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </PresentationPage>

                        {/* SYSTEM INTEGRITY */}
                        <PresentationPage pageNum={10} totalPages={totalPages} title="System Integrity Log">
                            <SectionTitle>IX. Institutional Event Registry</SectionTitle>
                            <div className="space-y-3">
                                {report.systemLogs?.map(log => (
                                    <div key={log.id} className="p-3 border-b border-slate-100 flex justify-between gap-4 text-[9px]">
                                        <div className="flex-1"><span className="font-black text-indigo-600 uppercase mr-2">[{log.category}]</span> <span className="text-slate-700 leading-relaxed font-medium">{log.details}</span></div>
                                        <div className="text-right text-slate-300 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</div>
                                    </div>
                                ))}
                            </div>
                        </PresentationPage>

                        {/* SUMMARY & SIGN OFF */}
                        <PresentationPage pageNum={11} totalPages={totalPages} title="Executive Summary & Certification">
                            <SectionTitle>X. Executive Narrative & Authentication</SectionTitle>
                            <section className="flex-1 bg-slate-50 p-10 rounded-[3rem] border border-slate-200 shadow-inner mb-12 relative">
                                <div className="relative z-10 text-slate-700 leading-[2] font-serif text-lg whitespace-pre-wrap italic">{report.summary}</div>
                            </section>
                            <div className="grid grid-cols-2 gap-16">
                                <div className="space-y-4"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Personnel Acknowledgment</p><div className="border-b-2 border-slate-900 h-12 flex items-end pb-2 italic text-slate-900 font-bold text-lg px-2">{report.submittedBy}</div><p className="text-[8px] font-bold text-slate-400 uppercase">AUTH DATE: {new Date(report.timestamp).toLocaleDateString()}</p></div>
                                <div className="space-y-4"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Supervisor Authorization</p><div className="border-b-2 border-slate-900 h-12 flex items-end pb-2 italic text-slate-900 font-bold text-lg px-2">{report.reviewedBy || 'PENDING FINAL APPROVAL'}</div><p className="text-[8px] font-bold text-slate-400 uppercase">STATUS: {report.status}</p></div>
                            </div>
                            <div className="mt-10 pt-10 border-t border-slate-100"><div dangerouslySetInnerHTML={{ __html: generateFormSignature(currentUser!) }} /></div>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03]"><div className="text-[140px] font-black text-black border-[15px] border-black p-20 rounded-full">CERTIFIED</div></div>
                        </PresentationPage>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default MonthlyCloseReportView;