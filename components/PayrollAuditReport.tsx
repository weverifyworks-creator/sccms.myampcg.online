import React, { useState, useMemo } from 'react';
import { CommissionRequest, TimeClockEntry, User, PayAdjustment } from '../types';

interface PayrollAuditReportProps {
  onClose: () => void;
  users: User[];
  commissionRequests: CommissionRequest[];
  timeClockEntries: TimeClockEntry[];
  payAdjustments: PayAdjustment[];
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const formatDuration = (ms: number): string => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
};

const PayrollAuditReport: React.FC<PayrollAuditReportProps> = ({ onClose, users, commissionRequests, timeClockEntries, payAdjustments, onComposeWithAttachment }) => {
    const [isGenerating, setIsGenerating] = useState(false);

    // Strict Thursday Context: Compiling data from the current week (Mon-Thu) or full prior week
    const { startStr, endStr, startDate, endDate } = useMemo(() => {
        const d = new Date();
        const day = d.getDay();
        
        // Target: Previous full week (Monday - Sunday)
        // Adjust back to previous Monday
        const prevMon = new Date(d);
        const daysSinceMon = (day === 0 ? 6 : day - 1);
        prevMon.setDate(d.getDate() - daysSinceMon - 7);
        prevMon.setHours(0,0,0,0);
        
        const prevSun = new Date(prevMon);
        prevSun.setDate(prevMon.getDate() + 6);
        prevSun.setHours(23,59,59,999);

        return {
            startStr: prevMon.toLocaleDateString(),
            endStr: prevSun.toLocaleDateString(),
            startDate: prevMon,
            endDate: prevSun
        };
    }, []);

    const auditData = useMemo(() => {
        return users.filter(u => u.role !== 'admin').map(user => {
            const userCommissions = commissionRequests.filter(r => 
                r.userId === user.id && 
                (r.status === 'Approved' || r.status === 'Paid') && 
                new Date(r.serviceDate) >= startDate && 
                new Date(r.serviceDate) <= endDate
            );
            
            const userAdjs = payAdjustments.filter(a => 
                a.userId === user.id && 
                new Date(a.date) >= startDate && 
                new Date(a.date) <= endDate
            );
            
            const userTime = timeClockEntries.filter(e => 
                e.userId === user.id && 
                new Date(e.date) >= startDate && 
                new Date(e.date) <= endDate
            );
            
            const totalCommission = userCommissions.reduce((s, c) => s + c.amount, 0);
            const totalAdjs = userAdjs.reduce((s, a) => s + (a.type === 'Deduction' ? -a.amount : a.amount), 0);
            
            const totalTenureMs = userTime.reduce((s, e) => {
                if (e.isManualTenure && e.manualDuration) return s + (e.manualDuration * 3600000);
                if (e.timeOut && e.timeIn) return s + (new Date(e.timeOut).getTime() - new Date(e.timeIn).getTime());
                return s;
            }, 0);
            
            const hourlyRate = user.hourlyRate || 0;
            const tenureHours = totalTenureMs / (1000 * 60 * 60);
            const tenurePay = tenureHours * hourlyRate;

            return {
                user,
                totalCommission,
                totalAdjs,
                tenurePay,
                totalTenureMs,
                tenureHours,
                grandTotal: totalCommission + totalAdjs + tenurePay
            };
        }).filter(d => d.grandTotal > 0 || d.totalTenureMs > 0);
    }, [users, commissionRequests, payAdjustments, timeClockEntries, startDate, endDate]);

    const generatePdfBlob = async (): Promise<Blob | null> => {
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('payroll-audit-content');
        if (!input) return null;
        const canvas = await html2canvas(input, { scale: 2 });
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);
        return pdf.output('blob');
    };

    const handleEmail = async () => {
        setIsGenerating(true);
        const blob = await generatePdfBlob();
        if (blob) {
            onComposeWithAttachment(
                blob, 
                'weekly-payroll-report.pdf', 
                `Weekly Payroll Report: ${startStr} - ${endStr}`, 
                `Official labor and earnings audit for the period of ${startStr} to ${endStr}.\nTotal Disbursements Calculated for ${auditData.length} Personnel.`, 
                ''
            );
        }
        setIsGenerating(false);
    };

    return (
        <div className="bg-white rounded-3xl shadow-2xl border-t-8 border-indigo-900 w-full max-w-5xl h-[90vh] flex flex-col relative overflow-hidden animate-fade-in-fast max-h-[90vh] overflow-y-auto">
             <header className="p-6 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Weekly Payroll Report</h1>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Compiling: {startStr} - {endStr}</p>
                </div>
                <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-4xl font-light">&times;</button>
            </header>

            <div id="payroll-audit-content" className="flex-1 overflow-y-auto p-12 bg-white">
                <div className="text-center mb-12">
                    <video 
                      src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                      autoPlay 
                      loop 
                      muted 
                      playsInline
                      className="h-20 mx-auto mb-6 grayscale rounded-xl" 
                    />
                    <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Labor & Earnings Compilation</h2>
                    <p className="text-slate-400 font-mono text-[10px] tracking-[0.3em] uppercase">Mandatory Thursday Regulatory Dispatch • v11.46</p>
                </div>

                <div className="space-y-12">
                    {auditData.map(data => (
                        <div key={data.user.id} className="border-b-2 border-slate-100 pb-8 last:border-0">
                            <div className="flex justify-between items-end mb-6">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{data.user.name}</h3>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Agent ID: {data.user.empId} • {data.user.employmentType}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-4xl font-black text-indigo-700 tracking-tighter">${data.grandTotal.toFixed(2)}</p>
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Gross Estimated Pay</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                                <div className="bg-white p-4">
                                    <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Tenure (Hrs)</p>
                                    <p className="text-lg font-bold text-slate-800">{data.tenureHours.toFixed(2)}</p>
                                    <p className="text-[7px] text-slate-400 uppercase tracking-tighter">Verified Sessions</p>
                                </div>
                                <div className="bg-white p-4">
                                    <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Base Wages</p>
                                    <p className="text-lg font-bold text-slate-800">${data.tenurePay.toFixed(2)}</p>
                                    <p className="text-[7px] text-slate-400 uppercase tracking-tighter">@ ${data.user.hourlyRate?.toFixed(2)}/hr</p>
                                </div>
                                <div className="bg-white p-4">
                                    <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Incentives</p>
                                    <p className="text-lg font-bold text-emerald-600">${data.totalCommission.toFixed(2)}</p>
                                    <p className="text-[7px] text-slate-400 uppercase tracking-tighter">Approved Comm.</p>
                                </div>
                                <div className="bg-white p-4">
                                    <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Adjustments</p>
                                    <p className="text-lg font-bold text-amber-600">${data.totalAdjs.toFixed(2)}</p>
                                    <p className="text-[7px] text-slate-400 uppercase tracking-tighter">Overrides</p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {auditData.length === 0 && (
                        <div className="py-20 text-center opacity-30 grayscale">
                             <span className="text-6xl">💸</span>
                             <p className="font-black uppercase tracking-widest text-sm mt-4">No payroll data compiled for this period.</p>
                        </div>
                    )}
                </div>
            </div>

            <footer className="p-6 bg-slate-50 border-t flex justify-end gap-4">
                <button onClick={onClose} className="py-4 px-8 bg-slate-200 text-slate-600 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-300 transition-all">Abort</button>
                <button onClick={handleEmail} disabled={isGenerating || auditData.length === 0} className="py-4 px-12 bg-indigo-700 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-800 transition-all uppercase tracking-widest text-xs active:scale-95 disabled:bg-slate-400">
                    {isGenerating ? 'Compiling PDF...' : 'Execute Payroll Dispatch'}
                </button>
            </footer>
        </div>
    );
};

export default PayrollAuditReport;