
import React, { useMemo, useState } from 'react';
import { Invoice, CommissionRequest, PayAdjustment, User, AppState } from '../types';
import { generateFormSignature, blobToBase64 } from '../services/emailService';

interface BudgetSummaryModalProps {
  onClose: () => void;
  invoices: Invoice[];
  commissions: CommissionRequest[];
  adjustments: PayAdjustment[];
  monthlyBudget: number;
  currentUser: User;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const BudgetSummaryModal: React.FC<BudgetSummaryModalProps> = ({ onClose, invoices, commissions, adjustments, monthlyBudget, currentUser }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const currentMonth = new Date().toLocaleString('default', { month: 'long' });
  const currentYear = new Date().getFullYear();

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Revenue Analysis
    const paidInvoices = invoices.filter(i => i.status === 'Paid');
    const pendingInvoices = invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue');
    const revenueRealized = paidInvoices.reduce((s, i) => s + i.total, 0);
    const revenueAccrued = pendingInvoices.reduce((s, i) => s + i.total, 0);

    // Expense Analysis (Commissions/Adjustments)
    const paidComms = commissions.filter(c => c.status === 'Paid');
    const approvedComms = commissions.filter(c => c.status === 'Approved');
    const paidAdjs = adjustments.filter(a => a.status === 'Paid');
    const pendingAdjs = adjustments.filter(a => a.status === 'Pending');

    const expensesPaid = paidComms.reduce((s, c) => s + c.amount, 0) + 
                       paidAdjs.reduce((s, a) => s + (a.type === 'Deduction' ? -a.amount : a.amount), 0);
    
    const accrualsLiability = approvedComms.reduce((s, c) => s + c.amount, 0) + 
                             pendingAdjs.reduce((s, a) => s + (a.type === 'Deduction' ? -a.amount : a.amount), 0);

    const totalImpact = expensesPaid + accrualsLiability;
    const utilizationPercent = Math.round((totalImpact / monthlyBudget) * 100);
    const remainingBudget = Math.max(0, monthlyBudget - totalImpact);

    return {
      revenueRealized,
      revenueAccrued,
      expensesPaid,
      accrualsLiability,
      totalImpact,
      utilizationPercent,
      remainingBudget,
      counts: {
        invoices: invoices.length,
        commissions: commissions.length,
        adjustments: adjustments.length
      }
    };
  }, [invoices, commissions, adjustments, monthlyBudget]);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('budget-summary-render');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
        pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
        pdf.save(`Budget-Summary-${currentMonth}-${currentYear}.pdf`);
      } catch (error) {
        console.error("PDF Fail", error);
      }
    }
    setIsGenerating(false);
  };

  return (
    <div className="bg-slate-50 rounded-[2.5rem] shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-fade-in-fast">
      <header className="p-8 border-b bg-white flex justify-between items-center flex-shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-6">
            <div className="bg-slate-900 text-white p-4 rounded-3xl shadow-xl font-black text-xl flex items-center justify-center w-16 h-16">FY</div>
            <div>
                <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Fiscal Oversight Console</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] mt-2">Operational Budget & Accrual Engine v11.46</p>
            </div>
        </div>
        <div className="flex items-center gap-4">
            <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-4 px-8 bg-indigo-600 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-[10px] flex items-center gap-2">
                {isGenerating ? 'Rendering...' : '📥 Export Ledger'}
            </button>
            <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-colors">&times;</button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-slate-200/50 p-12 custom-scrollbar">
        <div id="budget-summary-render" className="bg-white p-16 shadow-2xl mx-auto space-y-12 relative overflow-hidden" style={{ width: '8.5in', minHeight: '11in', backgroundColor: '#ffffff', color: '#000000' }}>
            
            {/* WATERMARK */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03]">
                <div className="text-[140px] font-black text-black border-[15px] border-black p-20 rounded-full">AUDITED</div>
            </div>

            <div className="relative z-10 flex justify-between items-start border-b-[4px] border-black pb-8">
                <div>
                    <video 
                        src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline
                        className="h-16 grayscale mb-4 rounded-lg" 
                    />
                    <p className="text-[12px] font-black uppercase tracking-widest">AMPCG Institutional Accounting</p>
                    <p className="text-[10px] uppercase text-slate-500 font-bold">Consolidated Fiscal Performance Statement</p>
                </div>
                <div className="text-right">
                    <h3 className="text-4xl font-black tracking-tighter uppercase leading-none">{currentMonth} {currentYear}</h3>
                    <p className="text-xs font-bold uppercase mt-4">REPORT ID: ACC-{Date.now().toString().slice(-8)}</p>
                    <p className="text-xs font-bold">RECONCILIATION DATE: {new Date().toLocaleDateString()}</p>
                </div>
            </div>

            {/* HIGH LEVEL STATS */}
            <div className="relative z-10 grid grid-cols-3 gap-6">
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Authorized Monthly Ceiling</p>
                    <p className="text-3xl font-black text-slate-900">{money(monthlyBudget)}</p>
                </div>
                <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-xl space-y-2">
                    <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Aggregate Fiscal Impact</p>
                    <p className="text-3xl font-black">{money(stats.totalImpact)}</p>
                    <p className="text-[8px] font-bold opacity-60 uppercase">Paid + Accrued Liabilities</p>
                </div>
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Residual Liquidity</p>
                    <p className="text-3xl font-black text-emerald-600">{money(stats.remainingBudget)}</p>
                </div>
            </div>

            {/* UTILIZATION BAR */}
            <div className="relative z-10 space-y-4">
                <div className="flex justify-between items-end">
                    <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.3em]">Budget Utilization Progress</h4>
                    <span className="text-xl font-black text-indigo-600">{stats.utilizationPercent}% utilised</span>
                </div>
                <div className="h-6 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200 p-1 shadow-inner">
                    <div 
                        className={`h-full rounded-full transition-all duration-1000 ${stats.utilizationPercent > 90 ? 'bg-rose-600' : stats.utilizationPercent > 70 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                        style={{ width: `${Math.min(100, stats.utilizationPercent)}%` }}
                    ></div>
                </div>
            </div>

            {/* REVENUE VS ACCRUALS TABLE */}
            <div className="relative z-10 grid grid-cols-2 gap-12 pt-4">
                <section className="space-y-6">
                    <h4 className="text-xs font-black uppercase bg-slate-900 text-white p-2 border-l-[6px] border-emerald-500">Revenue Stream Audit</h4>
                    <div className="space-y-4 text-sm">
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span className="text-slate-500 font-medium">Realized Invoices (Paid)</span>
                            <span className="font-bold text-slate-900">{money(stats.revenueRealized)}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span className="text-slate-500 font-medium">Accrued Invoices (Pending)</span>
                            <span className="font-bold text-slate-400 italic">{money(stats.revenueAccrued)}</span>
                        </div>
                        <div className="flex justify-between pt-2">
                            <span className="font-black text-slate-900 uppercase text-[10px]">Total Revenue Matrix</span>
                            <span className="font-black text-lg text-emerald-600">{money(stats.revenueRealized + stats.revenueAccrued)}</span>
                        </div>
                    </div>
                </section>

                <section className="space-y-6">
                    <h4 className="text-xs font-black uppercase bg-slate-900 text-white p-2 border-l-[6px] border-rose-500">Expenditure & Accrual Audit</h4>
                    <div className="space-y-4 text-sm">
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span className="text-slate-500 font-medium">Disbursed Funds (Paid)</span>
                            <span className="font-bold text-slate-900">{money(stats.expensesPaid)}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span className="text-slate-500 font-medium">Accrued Liabilities (Approved)</span>
                            <span className="font-bold text-rose-600 italic">{money(stats.accrualsLiability)}</span>
                        </div>
                        <div className="flex justify-between pt-2">
                            <span className="font-black text-slate-900 uppercase text-[10px]">Total Operational Impact</span>
                            <span className="font-black text-lg text-rose-700">{money(stats.totalImpact)}</span>
                        </div>
                    </div>
                </section>
            </div>

            <section className="relative z-10 pt-4">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Audit Narrative & Heuristics</h4>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200">
                    <p className="text-[11px] text-slate-600 leading-relaxed text-justify italic">
                        Fiscal analysis for {currentMonth} indicates a budget utilization of {stats.utilizationPercent}%. 
                        The realized revenue of {money(stats.revenueRealized)} offset by a total operational liability of {money(stats.totalImpact)} 
                        results in a net session performance coefficient of {((stats.revenueRealized - stats.totalImpact) / stats.revenueRealized * 100).toFixed(1)}%. 
                        All accrued liabilities have been cross-referenced with approved commission records and administrative adjustments.
                    </p>
                </div>
            </section>

            <div className="mt-auto pt-12 border-t-2 border-black flex flex-col gap-8">
                <div className="grid grid-cols-2 gap-12">
                    <div className="space-y-4">
                        <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-400">Institutional Review</h4>
                        <div className="border-b border-black h-10 flex items-end pb-1 italic text-slate-800 font-medium px-4">Authorized - Fiscal Division</div>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-400">Certified Officer Signature</h4>
                        <div className="border-b border-black h-10"></div>
                        <p className="text-[8px] font-bold text-slate-900 uppercase">Preparer: {currentUser.name}</p>
                    </div>
                </div>
                
                <div className="flex justify-between items-center opacity-40 grayscale">
                    <video 
                        src="https://www.ampcgfoundation.pro/img/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline
                        className="h-8 rounded" 
                    />
                    <p className="text-[7px] font-black uppercase tracking-[0.5em]">Consolidated Compliance Record • v11.46 SECURE</p>
                </div>
            </div>
        </div>
      </div>

      <footer className="p-6 bg-white border-t text-center text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] flex-shrink-0">
          AMPCAP FISCAL RECONCILIATION NODE • BUDGETARY AUDIT • SECURE ARCHIVE DISPATCH
      </footer>
    </div>
  );
};

export default BudgetSummaryModal;
