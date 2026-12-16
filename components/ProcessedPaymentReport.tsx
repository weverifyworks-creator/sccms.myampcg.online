import React, { useState } from 'react';
import { ProcessedPayment, User } from '../types';

interface ProcessedPaymentReportProps {
  onClose: () => void;
  payments: ProcessedPayment[];
  currentUser: User;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ProcessedPaymentReport: React.FC<ProcessedPaymentReportProps> = ({ onClose, payments, currentUser }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [filter, setFilter] = useState('');

  const filteredPayments = payments.filter(p => 
    p.clientRef.toLowerCase().includes(filter.toLowerCase()) ||
    p.id.toLowerCase().includes(filter.toLowerCase()) ||
    p.processedBy.toLowerCase().includes(filter.toLowerCase())
  );

  const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('processed-payments-printable');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`Processed-Payments-${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (error) {
        console.error("Error generating PDF:", error);
        alert("Could not generate PDF document.");
      } finally {
        setIsGenerating(false);
      }
    }
  };

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border-t-[14px] border-emerald-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">Processed Payments Ledger</h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1.5">Official Transaction Reporting Terminal</p>
        </div>
        <div className="flex gap-4 items-center">
            <input 
                type="text" 
                placeholder="Filter ledger..." 
                value={filter} 
                onChange={e => setFilter(e.target.value)}
                className="p-3 px-6 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-3 px-8 bg-emerald-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-lg hover:bg-emerald-700 active:scale-95 transition-all">
                {isGenerating ? 'Compiling...' : 'Export PDF'}
            </button>
            <button onClick={onClose} className="text-slate-300 hover:text-red-600 text-5xl font-thin leading-none transition-colors">&times;</button>
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto p-12 bg-slate-50/50 custom-scrollbar">
        <div id="processed-payments-printable" className="bg-white p-12 shadow-sm rounded-lg border border-slate-200 mx-auto max-h-[90vh] overflow-y-auto" style={{ minWidth: '900px' }}>
          <header className="text-center mb-10 pb-10 border-b border-slate-100">
            <video 
              src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
              autoPlay 
              loop 
              muted 
              playsInline
              className="h-16 mx-auto mb-6 grayscale rounded-xl" 
            />
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Processed Transaction Report</h2>
            <p className="text-slate-400 font-mono text-[10px] tracking-[0.3em] uppercase mt-2">Verified Financial Dispatch Ledger • v11.46</p>
          </header>
          
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white uppercase font-black tracking-widest text-[10px]">
                <th className="p-4 border-r border-slate-700">Transaction ID</th>
                <th className="p-4 border-r border-slate-700">Timestamp</th>
                <th className="p-4 border-r border-slate-700">Comment / Client Reference</th>
                <th className="p-4 border-r border-slate-700">Agent</th>
                <th className="p-4 text-right">Amount (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map(payment => (
                <tr key={payment.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="p-4 font-mono text-xs text-slate-500">{payment.id}</td>
                  <td className="p-4 text-xs font-bold text-slate-600">{new Date(payment.timestamp).toLocaleString()}</td>
                  <td className="p-4 font-black text-slate-800 uppercase text-xs">{payment.clientRef}</td>
                  <td className="p-4 text-xs font-bold text-indigo-600 uppercase tracking-tight">{payment.processedBy}</td>
                  <td className="p-4 text-right font-black text-emerald-700 text-base">{money(payment.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-black border-t-2 border-slate-900">
                <td colSpan={4} className="p-6 text-right uppercase tracking-[0.2em] text-sm text-slate-500">Aggregate Processed Volume</td>
                <td className="p-6 text-right text-2xl text-emerald-800">{money(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
          
          {filteredPayments.length === 0 && (
             <div className="py-32 text-center opacity-20 grayscale">
                <span className="text-9xl block mb-6">📉</span>
                <p className="font-black uppercase tracking-[0.5em] text-sm">No Transaction Records Detected</p>
            </div>
          )}

          <div className="mt-20 pt-10 border-t border-slate-100 flex justify-between items-center opacity-40 grayscale">
              <p className="text-[8px] font-black uppercase tracking-[0.4em] text-black">AMPCAP FINANCIAL AUDIT • SECURE TRANSACTION LEDGER</p>
              <p className="text-[8px] font-black uppercase tracking-[0.4em] text-black">© {new Date().getFullYear()} AMPCG LLP</p>
          </div>
        </div>
      </div>

      <footer className="p-4 bg-slate-900 text-center flex-shrink-0">
          <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.5em]">
              AUTHORIZED FISCAL COMPILATION • PROTECTED BY AMPCAP INFRASTRUCTURE • v11.46 SECURE
          </p>
      </footer>
    </div>
  );
};

// Fixed export name to match the component declaration 'ProcessedPaymentReport'
export default ProcessedPaymentReport;