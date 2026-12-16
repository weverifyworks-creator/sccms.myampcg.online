import React, { useState, useMemo } from 'react';
import QRCode from 'react-qr-code';
import { User, CommissionRequest, TimeClockEntry, PayAdjustment } from '../types';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PayPeriod {
  start: Date;
  end: Date;
  startStr: string;
  endStr: string;
  label: string;
}

interface PayStubProps {
  user: User;
  commissions: CommissionRequest[];
  timeEntries: TimeClockEntry[];
  adjustments: PayAdjustment[];
  onClose: () => void;
}

const money = (val: number) => val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const StatBox: React.FC<{ label: string; value: string; className?: string }> = ({ label, value, className }) => (
    <div className={`p-3 border border-slate-200 rounded-xl bg-slate-50/50 ${className}`}>
        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-xs font-black text-slate-800 uppercase truncate">{value}</p>
    </div>
);

const PayStub: React.FC<PayStubProps> = ({ user, commissions, timeEntries, adjustments, onClose }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const currentYear = new Date().getFullYear();

  // Generate 4 previous pay periods for selection
  const periods: PayPeriod[] = useMemo(() => {
    const p: PayPeriod[] = [];
    const d = new Date();
    const day = d.getDay();
    const currentMon = new Date(d);
    currentMon.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    currentMon.setHours(0,0,0,0);

    for (let i = 0; i < 4; i++) {
        const start = new Date(currentMon);
        start.setDate(currentMon.getDate() - (i * 7));
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23,59,59,999);
        
        p.push({
            start,
            end,
            startStr: start.toLocaleDateString(),
            endStr: end.toLocaleDateString(),
            label: i === 0 ? "Current Week" : `Prior Week - ${i}`
        });
    }
    return p;
  }, []);

  const [selectedPeriodIndex, setSelectedPeriodIndex] = useState(0);
  const activePeriod = periods[selectedPeriodIndex];

  const stats = useMemo(() => {
    const filteredTime = timeEntries.filter(e => {
        const d = new Date(e.date);
        return e.userId === user.id && d >= activePeriod.start && d <= activePeriod.end;
    });
    const filteredComms = commissions.filter(c => {
        const d = new Date(c.serviceDate);
        return c.userId === user.id && (c.status === 'Approved' || c.status === 'Paid') && d >= activePeriod.start && d <= activePeriod.end;
    });
    const filteredAdjs = adjustments.filter(a => {
        const d = new Date(a.date);
        return a.userId === user.id && d >= activePeriod.start && d <= activePeriod.end;
    });

    const totalHours = filteredTime.reduce((sum, e) => {
      if (e.isManualTenure && e.manualDuration) return sum + e.manualDuration;
      if (e.timeOut) return sum + ((new Date(e.timeOut).getTime() - new Date(e.timeIn).getTime()) / 3600000);
      return sum;
    }, 0);

    const hourlyRate = user.hourlyRate || 0;
    const hourlyPay = totalHours * hourlyRate;
    const commissionPay = filteredComms.reduce((sum, c) => sum + c.amount, 0);
    const adjustmentPay = filteredAdjs.reduce((sum, a) => sum + (a.type === 'Deduction' ? -a.amount : a.amount), 0);
    
    const grossPay = hourlyPay + commissionPay + adjustmentPay;

    // Automated Tax Logic using Onboarding/W-9 Elections
    const isW2 = user.employmentType !== 'Contract Employee';
    const w9 = user.w9Data;
    const electionStatus = w9?.filingStatus || 'Single';
    const electionDependents = w9?.dependents || 0;
    
    let fedTax = 0;
    let ssTax = 0;
    let medicareTax = 0;

    if (isW2 && grossPay > 0) {
        // Base Federal rates based on Filing Status
        let fedRate = 0.12; // Single default
        if (electionStatus === 'Married Filing Jointly') fedRate = 0.10;
        else if (electionStatus === 'Head of Household') fedRate = 0.11;

        // Deduction for dependents (0.5% reduction per allowance, min 5%)
        const depCredit = electionDependents * 0.005;
        fedRate = Math.max(0.05, fedRate - depCredit);
        
        fedTax = grossPay * fedRate;
        ssTax = grossPay * 0.062;
        medicareTax = grossPay * 0.0145;
    }

    const totalDeductions = fedTax + ssTax + medicareTax;
    const netPay = Math.max(0, grossPay - totalDeductions);

    return {
      hours: totalHours.toFixed(2),
      hourlyRate,
      hourlyPay,
      commissionPay,
      adjustmentPay,
      grossPay,
      fedTax,
      ssTax,
      medicareTax,
      totalDeductions,
      netPay,
      isW2,
      comms: filteredComms,
      adjs: filteredAdjs,
      electionStatus,
      electionDependents,
      ytdGross: grossPay * 42, // Simulated YTD projection
      ytdNet: netPay * 42,     // Simulated YTD projection
    };
  }, [user, commissions, timeEntries, adjustments, activePeriod]);

  const handleExecutePrint = async () => {
    setIsGenerating(true);
    try {
      const exported = await exportElementToPdf('pay-stub-document', `AMPCG-PayStub-${user.empId}-${activePeriod.endStr}.pdf`);
      if (!exported) {
        window.print();
      }
    } catch (e) {
      try { window.print(); } catch (err) { console.error("Print fail", err); }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    await exportElementToPdf('pay-stub-document', `AMPCG-PayStub-${user.empId}-${activePeriod.endStr}`);
    setIsGenerating(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 z-[5000] flex flex-col items-center justify-start p-4 md:py-10 backdrop-blur-md overflow-y-auto">
      
      <div className="w-full max-w-5xl flex flex-col md:flex-row gap-4 justify-between items-center mb-6 print-hide shrink-0">
          <div className="flex items-center gap-4 bg-white/10 p-2 rounded-2xl border border-white/10 w-full md:w-auto overflow-x-auto">
              <select 
                  value={selectedPeriodIndex} 
                  onChange={e => setSelectedPeriodIndex(parseInt(e.target.value))}
                  className="bg-transparent text-white font-black uppercase text-[10px] tracking-widest outline-none cursor-pointer px-4 py-2 w-full md:w-auto"
              >
                  {periods.map((p, i) => <option key={i} value={i} className="text-slate-900">{p.label} ({p.startStr} - {p.endStr})</option>)}
              </select>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
              <button onClick={handleExecutePrint} className="py-3 px-6 bg-indigo-600 text-white font-black rounded-xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-[10px] flex items-center gap-2 shrink-0">
                  🖨️ Execute Print / Save PDF
              </button>
              <button onClick={handleDownload} disabled={isGenerating} className="py-3 px-6 bg-blue-600 text-white font-black rounded-xl shadow-xl hover:bg-blue-700 active:scale-95 transition-all uppercase tracking-widest text-[10px] flex items-center gap-2 shrink-0">
                  {isGenerating ? 'Rendering...' : '📥 Save PDF File'}
              </button>
              <button onClick={onClose} className="py-3 px-6 bg-white text-slate-900 font-black rounded-xl uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all shadow-lg shrink-0">Close</button>
          </div>
      </div>

      <div id="pay-stub-document" className="bg-white shadow-2xl p-10 flex flex-col gap-8 relative overflow-hidden shrink-0" style={{ width: '8.5in', minHeight: '11in', backgroundColor: '#ffffff', color: '#000000' }}>
        
        {/* WATERMARK */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] rotate-[-35deg] select-none">
            <p className="text-[200px] font-black uppercase border-[40px] border-black p-20 rounded-full">Audited</p>
        </div>

        {/* HEADER */}
        <div className="relative z-10 flex justify-between items-start border-b-[3px] border-black pb-8">
            <div className="space-y-4">
                <video 
                    src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                    autoPlay 
                    loop 
                    muted 
                    playsInline
                    className="h-24 w-auto grayscale mb-4 rounded-xl shadow-sm" 
                />
                <div className="space-y-1">
                    <p className="text-2xl font-black uppercase tracking-tighter text-black">AMPCG LLP</p>
                    <p className="text-[11px] font-bold uppercase text-slate-500 tracking-widest">Compliance & Audit Professionals</p>
                    <p className="text-[10px] font-medium leading-tight">www.weverify.works<br/>www.myampcaps.com</p>
                </div>
            </div>

            <div className="text-right">
                <h1 className="text-4xl font-black uppercase tracking-tighter mb-4 text-black">Earnings Statement</h1>
                <div className="inline-grid grid-cols-2 gap-x-6 gap-y-1.5 text-[10px] text-left border-l-2 border-slate-200 pl-6 bg-slate-50 p-4 rounded-lg">
                    <span className="font-bold text-slate-400 uppercase">Employee Name:</span> <span className="font-black uppercase">{user.name}</span>
                    <span className="font-bold text-slate-400 uppercase">Employee ID:</span> <span className="font-black font-mono">{user.empId}</span>
                    <span className="font-bold text-slate-400 uppercase">SSN (Last 4):</span> <span className="font-black font-mono">***-**-{user.w9Data?.ssn.slice(-4) || 'XXXX'}</span>
                    <span className="font-bold text-slate-400 uppercase">Period Start:</span> <span className="font-bold">{activePeriod.startStr}</span>
                    <span className="font-bold text-slate-400 uppercase">Period End:</span> <span className="font-bold">{activePeriod.endStr}</span>
                    <span className="font-bold text-slate-400 uppercase">Payment Date:</span> <span className="font-bold text-indigo-700">{new Date(activePeriod.end.getTime() + 172800000).toLocaleDateString()}</span>
                </div>
            </div>
        </div>

        {/* EMPLOYEE SUMMARY */}
        <div className="relative z-10 grid grid-cols-4 gap-px bg-black border border-black overflow-hidden rounded-sm shadow-sm">
            <StatBox label="Employee Name" value={user.name} className="bg-white border-none" />
            <StatBox label="Social Security #" value={`***-**-${user.w9Data?.ssn.slice(-4) || 'XXXX'}`} className="bg-white border-none" />
            <StatBox label="Tax Status Election" value={stats.electionStatus} className="bg-white border-none" />
            <StatBox label="Allowances / Dependents" value={stats.electionDependents.toString()} className="bg-white border-none" />
        </div>

        {/* EARNINGS TABLE */}
        <div className="relative z-10 space-y-2">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">Earnings Summary</h3>
            <table className="w-full border-collapse border border-black text-[10px]">
                <thead>
                    <tr className="bg-slate-100 font-black uppercase">
                        <th className="p-2 border border-black text-left">Description</th>
                        <th className="p-2 border border-black text-center">Rate</th>
                        <th className="p-2 border border-black text-center">Hours/Units</th>
                        <th className="p-2 border border-black text-right">Period Totals</th>
                        <th className="p-2 border border-black text-right">Year-To-Date</th>
                    </tr>
                </thead>
                <tbody className="font-medium">
                    <tr>
                        <td className="p-2 border border-black font-bold">REGULAR EARNINGS (HOURLY)</td>
                        <td className="p-2 border border-black text-center">${stats.hourlyRate.toFixed(2)}</td>
                        <td className="p-2 border border-black text-center">{stats.hours}</td>
                        <td className="p-2 border border-black text-right font-black">${money(stats.hourlyPay)}</td>
                        <td className="p-2 border border-black text-right text-slate-400">${money(stats.hourlyPay * 42)}</td>
                    </tr>
                    {stats.comms.map(c => (
                        <tr key={c.id}>
                            <td className="p-2 border border-black pl-6">COMMISSION: {c.item} ({c.clientName})</td>
                            <td className="p-2 border border-black text-center">FLAT</td>
                            <td className="p-2 border border-black text-center">1.00</td>
                            <td className="p-2 border border-black text-right font-black">${money(c.amount)}</td>
                            <td className="p-2 border border-black text-right text-slate-400">--</td>
                        </tr>
                    ))}
                    {stats.adjs.map(a => (
                        <tr key={a.id}>
                            <td className="p-2 border border-black pl-6 uppercase italic">{a.type}: {a.reason}</td>
                            <td className="p-2 border border-black text-center">--</td>
                            <td className="p-2 border border-black text-center">--</td>
                            <td className={`p-2 border border-black text-right font-black ${a.type === 'Deduction' ? 'text-red-700' : ''}`}>
                                {a.type === 'Deduction' ? '-' : '+'}${money(a.amount)}
                            </td>
                            <td className="p-2 border border-black text-right text-slate-400">--</td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="bg-slate-50 font-black">
                        <td colSpan={3} className="p-3 border border-black text-right uppercase tracking-widest">Gross Pay Breakdown</td>
                        <td className="p-3 border border-black text-right text-sm">${money(stats.grossPay)}</td>
                        <td className="p-3 border border-black text-right text-sm text-slate-500">${money(stats.ytdGross)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>

        {/* DEDUCTIONS & WITHHOLDINGS */}
        <div className="relative z-10 grid grid-cols-2 gap-12">
            <div className="space-y-2">
                <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">Taxes & Deductions (Based on Elections)</h3>
                <table className="w-full border-collapse border border-black text-[9px]">
                    <thead>
                        <tr className="bg-slate-100 uppercase font-black">
                            <th className="p-1.5 border border-black text-left">Description</th>
                            <th className="p-1.5 border border-black text-right">Current</th>
                            <th className="p-1.5 border border-black text-right">YTD</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr><td className="p-1.5 border border-black font-bold">Federal Income Tax</td><td className="p-1.5 border border-black text-right font-black text-red-700">-${money(stats.fedTax)}</td><td className="p-1.5 border border-black text-right text-slate-400">-${money(stats.fedTax * 42)}</td></tr>
                        <tr><td className="p-1.5 border border-black font-bold">Social Security (OASDI)</td><td className="p-1.5 border border-black text-right font-black text-red-700">-${money(stats.ssTax)}</td><td className="p-1.5 border border-black text-right text-slate-400">-${money(stats.ssTax * 42)}</td></tr>
                        <tr><td className="p-1.5 border border-black font-bold">Medicare (Hospital Tax)</td><td className="p-1.5 border border-black text-right font-black text-red-700">-${money(stats.medicareTax)}</td><td className="p-1.5 border border-black text-right text-slate-400">-${money(stats.medicareTax * 42)}</td></tr>
                    </tbody>
                    <tfoot>
                        <tr className="bg-slate-50 font-black uppercase">
                            <td className="p-2 border border-black text-right">Totals</td>
                            <td className="p-2 border border-black text-right text-red-800">-${money(stats.totalDeductions)}</td>
                            <td className="p-2 border border-black text-right text-slate-400">-${money(stats.totalDeductions * 42)}</td>
                        </tr>
                    </tfoot>
                </table>
                <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-lg mt-2">
                    <p className="text-[7px] text-indigo-700 font-black uppercase tracking-widest leading-tight">
                        Tax Basis Verification:<br/>
                        Filing: {stats.electionStatus}<br/>
                        Dependents: {stats.electionDependents}<br/>
                        Classification: {user.employmentType}
                    </p>
                </div>
            </div>

            <div className="flex flex-col justify-end">
                <div className="border-[6px] border-double border-slate-900 p-6 flex flex-col gap-4 shadow-sm bg-white">
                    <div className="flex justify-between items-end border-b-2 border-slate-200 pb-2">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Gross Earnings</span>
                        <span className="text-sm font-black text-black">${money(stats.grossPay)}</span>
                    </div>
                    <div className="flex justify-between items-end border-b-2 border-slate-200 pb-2">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Aggregate Deductions</span>
                        <span className="text-sm font-black text-red-600">-${money(stats.totalDeductions)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                        <span className="text-2xl font-black uppercase tracking-tighter text-black">Net Pay</span>
                        <span className="text-3xl font-black tracking-tighter text-blue-700">${money(stats.netPay)}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* AUDIT RECORD SECTION */}
        <div className="mt-auto pt-10 border-t-2 border-slate-950 flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-12">
                <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Personnel Acknowledgment</h4>
                    <div className="border-b border-black h-10"></div>
                    <p className="text-[8px] font-bold text-black uppercase">Recipient Signature: {user.name}</p>
                </div>
                <div className="flex gap-4 items-center border-l-2 border-black pl-8">
                    <div className="bg-white p-1 flex-shrink-0">
                        <QRCode value="https://www.ampcgllp.com/terms-agreements-policies" size={64} />
                    </div>
                    <div className="space-y-1.5">
                        <h4 className="text-[9px] font-black uppercase tracking-widest text-black leading-tight">Have any Questions or Details on our Policies or operations?</h4>
                        <p className="text-[8px] font-bold text-slate-500 uppercase">Visit <span className="text-blue-700">www.MyAMPCaps.com</span></p>
                        <p className="text-[8px] font-bold leading-tight text-slate-600 mt-1 italic">Did you know you can view and print your pay statements online Via the Portal?</p>
                        <p className="text-[8px] font-black text-black uppercase mt-1">Questions? visit <span className="text-blue-700">helpdesk.ampcgllp.com</span> or call 832.304.0123</p>
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-center opacity-40 grayscale pointer-events-none mt-4">
                <div className="font-mono text-[10px] tracking-widest text-black">
                    AUTH_NODE_TOKEN: {Date.now().toString(36).toUpperCase()}-{user.empId}
                </div>
                <div className="text-center">
                    <video 
                        src="https://www.ampcgfoundation.pro/img/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline
                        className="h-10 mx-auto rounded" 
                    />
                    <p className="text-[6px] font-black uppercase tracking-widest mt-1 text-black">Integrated Compliance Environment • v11.46</p>
                </div>
            </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center opacity-40 grayscale">
            <p className="text-[8px] font-black uppercase tracking-[0.4em] text-black">OFFICIAL EARNINGS SUMMARY • PROPERTY OF AMPCG LLP</p>
            <p className="text-[8px] font-black uppercase tracking-[0.4em] text-black">© {currentYear} AMPCG LLP</p>
        </div>

      </div>
    </div>
  );
};

export default PayStub;