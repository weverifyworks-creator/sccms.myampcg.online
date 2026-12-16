import React, { useState } from 'react';
import { Invoice, WorkLog, Directive, User, QuickLogEntry, ClientProgramProfile } from '../types';

interface ReportViewProps {
    dateRange: string;
    openInvoices: Invoice[];
    logs: WorkLog[];
    recentDirectives: (Directive & { formattedDate: string; })[];
    weekQuickLogs: QuickLogEntry[];
    onClose: () => void;
    handleEmailReport: () => void;
    handleGeneratePdf: () => void;
    isGenerating: boolean;
    clientProgramProfiles?: ClientProgramProfile[];
    activePrograms?: any[];
}

const ReportView: React.FC<ReportViewProps> = ({ 
    dateRange, 
    openInvoices, 
    logs, 
    recentDirectives, 
    weekQuickLogs, 
    onClose, 
    handleEmailReport, 
    handleGeneratePdf, 
    isGenerating,
    clientProgramProfiles = [],
    activePrograms = []
}) => (
     <>
        <div id="weekly-report-content" className="flex-1 overflow-y-auto p-8 bg-white text-gray-800">
            <header className="text-center mb-8 border-b pb-4">
                {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
                <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-72 h-auto mx-auto mb-4" />
                <h1 className="text-4xl font-extrabold text-gray-800">Weekly Activity & Compliance Report</h1>
                <p className="text-gray-600 mt-2 text-lg">{dateRange}</p>
            </header>

            {/* Compliance & Certification Monitoring Section */}
            <section className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-amber-500 pb-2 flex items-center gap-2">
                    <span>🛡️</span> Compliance: Certification Monitoring & Expiring CF#s
                </h2>
                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
                    <table className="min-w-full divide-y divide-gray-200 text-left">
                        <thead className="bg-gray-50 text-xs font-bold text-gray-700 uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">CF#</th>
                                <th className="px-4 py-3">Program</th>
                                <th className="px-4 py-3">Cert Type</th>
                                <th className="px-4 py-3">Effective Date</th>
                                <th className="px-4 py-3">Expiration Date</th>
                                <th className="px-4 py-3">Max Award</th>
                                <th className="px-4 py-3">Compliance Info & Schedule</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200 text-xs">
                            {clientProgramProfiles && clientProgramProfiles.length > 0 ? clientProgramProfiles.map(profile => {
                                const progName = activePrograms?.find(p => p.id === profile.programId)?.name || 'N/A';
                                
                                // Retrieve SubsidySync parameters if any from ticData or fallback
                                const certType = profile.certificationType || profile.ticData?.certFrequency || 'Annual';
                                const maxAward = profile.ticData?.maxAwardAmount ? `$${parseFloat(profile.ticData.maxAwardAmount).toLocaleString()}` : 'N/A';
                                const compNotes = profile.ticData?.specialNotes || 'Standard compliance monitoring process.';
                                
                                // Determine compliance status highlight
                                const isExpiring = profile.certificationExpirationDate ? (new Date(profile.certificationExpirationDate).getTime() - new Date().getTime()) < 30 * 24 * 60 * 60 * 1000 : false;
                                const isOverdue = profile.certificationExpirationDate ? new Date(profile.certificationExpirationDate).getTime() < new Date().getTime() : false;
                                
                                let statusBadge = (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800">
                                        COMPLIANT
                                    </span>
                                );
                                if (isOverdue) {
                                    statusBadge = (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                                            OVERDUE / CHANGE REQ
                                        </span>
                                    );
                                } else if (isExpiring) {
                                    statusBadge = (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 animate-pulse">
                                            EXPIRING SOON
                                        </span>
                                    );
                                } else if (!profile.certificationDate) {
                                    statusBadge = (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-800">
                                            PENDING INITIAL
                                        </span>
                                    );
                                }

                                return (
                                    <tr key={profile.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-mono font-medium text-gray-900">{profile.clientFileNumber}</td>
                                        <td className="px-4 py-3 font-medium text-gray-700">{progName}</td>
                                        <td className="px-4 py-3">
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 uppercase">
                                                {certType}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">{profile.certificationDate || 'Pending'}</td>
                                        <td className="px-4 py-3 text-gray-600">{profile.certificationExpirationDate || 'N/A'}</td>
                                        <td className="px-4 py-3 text-gray-600 font-medium">{maxAward}</td>
                                        <td className="px-4 py-3">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-1.5">{statusBadge}</div>
                                                <p className="text-[11px] text-gray-500 italic max-w-xs">{compNotes}</p>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={7} className="px-4 py-4 text-center text-gray-500">No active CF compliance records monitored.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-red-500 pb-2">Open Invoices Summary</h2>
                <div className="space-y-4">
                    {openInvoices.length > 0 ? openInvoices.map(invoice => (
                        <div key={invoice.id} className="p-3 bg-red-50 border border-red-200 rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-bold text-gray-800">{invoice.client}</p>
                                <p className="text-sm text-gray-600">Date: {invoice.date} | Status: <span className="font-semibold">{invoice.status}</span></p>
                            </div>
                            <p className="text-lg font-bold text-red-600">${invoice.total.toFixed(2)}</p>
                        </div>
                    )) : <p className="text-center text-gray-500 py-4">No open invoices.</p>}
                </div>
            </section>

            <section className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-green-500 pb-2">Work Log Summary</h2>
                <div className="space-y-4">
                    {logs.length > 0 ? logs.map(log => (
                         <div key={log.id} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                            <p className="text-sm text-gray-500 font-semibold">{log.timestamp}</p>
                            <p className="mt-1 text-gray-800"><strong>Task:</strong> {log.task}</p>
                            <p className="text-gray-800"><strong>Time Spent:</strong> {log.time}</p>
                        </div>
                    )) : <p className="text-center text-gray-500 py-4">No work logs submitted for this week.</p>}
                </div>
            </section>

            <section className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-purple-500 pb-2">Quick Log Summary</h2>
                <div className="space-y-4">
                    {weekQuickLogs.length > 0 ? weekQuickLogs.map(log => (
                         <div key={log.id} className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                            <p className="text-sm text-gray-500 font-semibold">{new Date(log.timestamp).toLocaleString()}</p>
                            <p className="mt-1 text-gray-800"><strong>User:</strong> {log.userName}</p>
                            {log.note && <p className="text-gray-800"><strong>Note:</strong> {log.note}</p>}
                        </div>
                    )) : <p className="text-center text-gray-500 py-4">No quick logs submitted for this week.</p>}
                </div>
            </section>

            <section>
                <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-blue-500 pb-2">Recent Directives</h2>
                <div className="space-y-4">
                    {recentDirectives.length > 0 ? recentDirectives.map(dir => (
                        <div key={dir.id} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="font-bold text-gray-800">{dir.principalName}</p>
                            <p className="text-sm text-gray-600">File: {dir.fileName}</p>
                            <p className="text-sm text-gray-600">Created: {dir.formattedDate}</p>
                        </div>
                    )) : <p className="text-center text-gray-500 py-4">No new directives created.</p>}
                </div>
            </section>
        </div>
        <div className="print-hide p-6 bg-gray-50 border-t flex justify-end gap-4">
            <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-black font-semibold rounded-lg hover:bg-gray-300">Close</button>
            <button onClick={handleEmailReport} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
                Email Report
            </button>
            <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-6 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:bg-gray-400">
                {isGenerating ? 'Generating PDF...' : 'Save as PDF'}
            </button>
        </div>
    </>
);

interface WeeklyReportProps {
  onClose: () => void;
  invoices: Invoice[];
  logs: WorkLog[];
  quickLogs: QuickLogEntry[];
  currentUser: User;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
  clientProgramProfiles?: ClientProgramProfile[];
  activePrograms?: any[];
}

const WeeklyReport: React.FC<WeeklyReportProps> = ({ 
    onClose, 
    invoices, 
    logs, 
    quickLogs, 
    currentUser, 
    onComposeWithAttachment,
    clientProgramProfiles = [],
    activePrograms = []
}) => {
    const mockDirectives: Directive[] = [];

    const today = new Date();
    const dayOfWeek = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const dateRange = `${startOfWeek.toLocaleDateString()} - ${endOfWeek.toLocaleDateString()}`;

    const openInvoices = invoices.filter(invoice => {
        const invoiceDate = new Date(invoice.date);
        return invoice.status !== 'Paid' && invoiceDate >= startOfWeek && invoiceDate <= endOfWeek;
    });

    const weekLogs = logs.filter(log => {
        const logDate = new Date(log.timestamp);
        return logDate >= startOfWeek && logDate <= endOfWeek;
    });

    const weekQuickLogs = quickLogs.filter(log => {
        const logDate = new Date(log.timestamp);
        return logDate >= startOfWeek && logDate <= endOfWeek;
    });

    const recentDirectives = mockDirectives.map(d => ({ ...d, formattedDate: d.timestamp.toLocaleString() }));
    
    const [isGenerating, setIsGenerating] = useState(false);
    
    const generatePdfBlob = async (): Promise<Blob | null> => {
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('weekly-report-content');
        if (!input) return null;

        try {
            const canvas = await html2canvas(input, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            return pdf.output('blob');
        } catch (error) {
            console.error("Error generating PDF blob:", error);
            return null;
        }
    };

    const handleGeneratePdf = async () => {
        setIsGenerating(true);
        const pdfBlob = await generatePdfBlob();
        if (pdfBlob) {
            const url = URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `weekly-report-${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
        setIsGenerating(false);
    };

    const handleEmailReport = async () => {
        setIsGenerating(true);
        const pdfBlob = await generatePdfBlob();
        if (pdfBlob) {
            onComposeWithAttachment(
                pdfBlob,
                'weekly-report.pdf',
                `AMPCG Weekly Report: ${dateRange}`,
                'Greetings,\n\nPlease find the attached weekly report.\n\nBest regards,',
                ''
            );
        }
        setIsGenerating(false);
    };
    
    return (
        <div style={{ width: '900px', height: '90vh', resize: 'both', overflow: 'hidden' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
             <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold z-10">&times;</button>
             <ReportView 
                dateRange={dateRange}
                openInvoices={openInvoices}
                logs={weekLogs}
                recentDirectives={recentDirectives}
                weekQuickLogs={weekQuickLogs}
                onClose={onClose}
                handleEmailReport={handleEmailReport}
                handleGeneratePdf={handleGeneratePdf}
                isGenerating={isGenerating}
                clientProgramProfiles={clientProgramProfiles}
                activePrograms={activePrograms}
            />
        </div>
    );
};

export default WeeklyReport;
