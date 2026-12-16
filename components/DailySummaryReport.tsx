import React, { useState } from 'react';
import { Lead, WorkLog, Invoice, CallLog, User } from '../types';

interface DailySummaryReportProps {
  onClose: () => void;
  leads: Lead[];
  workLogs: WorkLog[];
  invoices: Invoice[];
  callLogs: CallLog[];
  currentUser: User;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const ReportView: React.FC<{
    todayLocaleString: string;
    todaysLeads: Lead[];
    todaysWorkLogs: WorkLog[];
    todaysInvoices: Invoice[];
    todaysCallLogs: CallLog[];
    handleEmailReport: () => void;
    handleGeneratePdf: () => Promise<void>;
    isGenerating: boolean;
}> = ({ todayLocaleString, todaysLeads, todaysWorkLogs, todaysInvoices, todaysCallLogs, handleEmailReport, handleGeneratePdf, isGenerating }) => (
    <>
       <div id="daily-summary-content" className="flex-1 overflow-y-auto p-8 bg-white">
           <header className="text-center mb-8 border-b pb-4">
               {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
               <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-72 h-auto mx-auto mb-4" />
               <h1 className="text-4xl font-extrabold text-gray-800">Daily Activity Summary</h1>
               <p className="text-gray-600 mt-2 text-lg">{todayLocaleString}</p>
           </header>
           
           <section className="mb-6">
               <h2 className="text-xl font-bold text-gray-700 mb-3">New Leads ({todaysLeads.length})</h2>
               <div className="space-y-2">
                   {todaysLeads.length > 0 ? todaysLeads.map(lead => (
                       <div key={lead.id} className="p-2 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg">
                           <p className="font-semibold text-blue-800">{lead.fullName}</p>
                           <p className="text-sm text-gray-600">{lead.companyName || 'Individual'}</p>
                       </div>
                   )) : <p className="text-sm text-gray-600 italic">No new leads today.</p>}
               </div>
           </section>

           <section className="mb-6">
               <h2 className="text-xl font-bold text-gray-700 mb-3">Work Logs ({todaysWorkLogs.length})</h2>
               <div className="space-y-2">
                   {todaysWorkLogs.length > 0 ? todaysWorkLogs.map(log => (
                       <div key={log.id} className="p-2 bg-green-50 border-l-4 border-green-400 rounded-r-lg">
                           <p className="font-semibold text-green-800 truncate">{log.task}</p>
                           <p className="text-sm text-gray-600">Time Spent: {log.time}</p>
                       </div>
                   )) : <p className="text-sm text-gray-600 italic">No work logs submitted today.</p>}
               </div>
           </section>

           <section className="mb-6">
               <h2 className="text-xl font-bold text-gray-700 mb-3">Invoices Created ({todaysInvoices.length})</h2>
                <div className="space-y-2">
                   {todaysInvoices.length > 0 ? todaysInvoices.map(invoice => (
                       <div key={invoice.id} className="p-2 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg flex justify-between">
                           <p className="font-semibold text-yellow-800">{invoice.client}</p>
                           <p className="font-bold text-yellow-900">${invoice.total.toFixed(2)}</p>
                       </div>
                   )) : <p className="text-sm text-gray-600 italic">No new invoices created today.</p>}
               </div>
           </section>

           <section>
               <h2 className="text-xl font-bold text-gray-700 mb-3">Calls Logged ({todaysCallLogs.length})</h2>
               <div className="space-y-2">
                   {todaysCallLogs.length > 0 ? todaysCallLogs.map((log, index) => (
                       <div key={index} className="p-2 bg-purple-50 border-l-4 border-purple-400 rounded-r-lg flex justify-between">
                           <p className="font-semibold text-purple-800">{log.callerName}</p>
                           <p className="text-sm text-gray-600">Duration: {log.duration}</p>
                       </div>
                   )) : <p className="text-sm text-gray-600 italic">No calls logged today.</p>}
               </div>
           </section>
       </div>
       <div className="print-hide p-6 bg-gray-50 border-t flex justify-end gap-4">
           <button onClick={handleEmailReport} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
               Email Report
           </button>
           <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-6 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:bg-gray-400">
               {isGenerating ? 'Generating PDF...' : 'Save as PDF'}
           </button>
       </div>
   </>
);


const DailySummaryReport: React.FC<DailySummaryReportProps> = ({ onClose, leads, workLogs, invoices, callLogs, currentUser, onComposeWithAttachment }) => {
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    const todayLocaleString = today.toLocaleDateString();

    const isToday = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString() === todayLocaleString;
        } catch (e) {
            return false;
        }
    };
    
    const todaysLeads = leads.filter(lead => isToday(lead.submissionDate));
    const todaysWorkLogs = workLogs.filter(log => isToday(log.timestamp));
    const todaysInvoices = invoices.filter(invoice => invoice.date === todayString);
    const todaysCallLogs = callLogs.filter(log => isToday(log.timestamp));

    const [isGenerating, setIsGenerating] = useState(false);

    const generatePdfBlob = async (): Promise<Blob | null> => {
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('daily-summary-content');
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
            a.download = `daily-summary-${todayString}.pdf`;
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
                'daily-summary-report.pdf',
                `AMPCG Daily Summary: ${todayLocaleString}`,
                'Please find the attached daily summary report.\n\nBest regards,',
                ''
            );
        }
        setIsGenerating(false);
    };

    return (
        <div style={{ width: '800px', height: '90vh', resize: 'both', overflow: 'hidden' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
             <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold z-10">&times;</button>
             <ReportView 
                todayLocaleString={todayLocaleString}
                todaysLeads={todaysLeads}
                todaysWorkLogs={todaysWorkLogs}
                todaysInvoices={todaysInvoices}
                todaysCallLogs={todaysCallLogs}
                handleEmailReport={handleEmailReport}
                handleGeneratePdf={handleGeneratePdf}
                isGenerating={isGenerating}
            />
        </div>
    );
};

export default DailySummaryReport;