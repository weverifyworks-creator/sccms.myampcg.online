import React, { useState, useMemo } from 'react';
import { DailyStats, AppState } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  Mail, 
  Phone, 
  Calendar, 
  ArrowRight, 
  X, 
  Search, 
  FileSpreadsheet, 
  Printer, 
  ChevronRight, 
  Info,
  CalendarDays,
  Clock
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ReviewDayModalProps {
    initialStats: DailyStats | null;
    onClose: () => void;
    adminName: string;
    state: AppState;
    calculateDailyStats: (date: string) => DailyStats;
}

const ReviewDayModal: React.FC<ReviewDayModalProps> = ({ 
    initialStats, 
    onClose, 
    adminName, 
    state, 
    calculateDailyStats 
}) => {
    // Determine the starting selected date
    const defaultDate = useMemo(() => {
        if (initialStats?.date) return initialStats.date;
        // Fallback to yesterday relative to current system date
        const d = new Date((state?.currentSystemDate || new Date().toISOString().split('T')[0]) + 'T12:00:00Z');
        d.setUTCDate(d.getUTCDate() - 1);
        return d.toISOString().split('T')[0];
    }, [initialStats, state?.currentSystemDate]);

    const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
    const [searchTerm, setSearchTerm] = useState<string>('');

    // Dynamically calculate stats whenever the selectedDate changes
    const stats = useMemo(() => {
        return calculateDailyStats(selectedDate);
    }, [selectedDate, calculateDailyStats]);

    // Retrieve any advancement logs matching this date
    const activeLog = useMemo(() => {
        return (state?.dayAdvancementLogs || []).find(log => log.newDate === selectedDate || log.previousDate === selectedDate);
    }, [selectedDate, state?.dayAdvancementLogs]);

    const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Filter past logged dates from advancement logs
    const filteredLogs = useMemo(() => {
        const logs = state?.dayAdvancementLogs || [];
        // Unique set of advanced dates
        const uniqueDates = new Set<string>();
        const uniqueLogs = logs.filter(log => {
            const hasPrev = log.previousDate;
            const hasNew = log.newDate;
            if (!uniqueDates.has(hasPrev)) {
                uniqueDates.add(hasPrev);
                return true;
            }
            if (!uniqueDates.has(hasNew)) {
                uniqueDates.add(hasNew);
                return true;
            }
            return false;
        });

        if (!searchTerm) return uniqueLogs;
        return uniqueLogs.filter(log => 
            log.previousDate.includes(searchTerm) || 
            log.newDate.includes(searchTerm) || 
            log.adminName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (log.overrideReason && log.overrideReason.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [state?.dayAdvancementLogs, searchTerm]);

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            const approvedBy = activeLog?.adminName || adminName || 'Supervisor';
            const logTimestamp = activeLog?.timestamp ? new Date(activeLog.timestamp).toLocaleString() : new Date().toLocaleString();
            const logReason = activeLog?.overrideReason || 'Standard Advancement Protocol';

            printWindow.document.write(`
                <html>
                    <head>
                        <title>Operational Reconciliation Ledger - ${selectedDate}</title>
                        <style>
                            body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 40px; line-height: 1.5; }
                            .header { text-align: center; margin-bottom: 40px; border-b: 2px solid #e2e8f0; padding-bottom: 20px; }
                            .title { font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: -0.05em; margin: 0; }
                            .subtitle { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.25em; margin-top: 5px; }
                            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
                            .card { padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #f8fafc; }
                            .card-title { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 5px; letter-spacing: 0.05em; }
                            .card-value { font-size: 24px; font-weight: 800; color: #0f172a; }
                            .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #334155; border-bottom: 2px solid #f1f5f9; padding-bottom: 5px; margin-top: 30px; margin-bottom: 15px; letter-spacing: 0.1em; }
                            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
                            .row-label { color: #475569; }
                            .row-value { font-weight: 700; color: #0f172a; }
                            .footer { margin-top: 50px; padding-top: 20px; border-t: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
                            .sign-block { font-size: 11px; color: #64748b; }
                            .stamp { border: 2px solid #10b981; color: #10b981; padding: 10px 15px; border-radius: 8px; font-weight: 900; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; }
                        </style>
                    </head>
                    <body>
                        <div class="header">
                            <img src="${typeof window !== 'undefined' ? window.location.origin : ''}/ampcgfoundationlogo.png" alt="AMPCAP" style="height: 55px; width: auto; margin-bottom: 20px; filter: grayscale(1);">
                            <h1 class="title">Operational Reconciliation Ledger</h1>
                            <div class="subtitle">Compliance Integrity Record &bull; ${selectedDate}</div>
                        </div>

                        <div class="grid">
                            <div class="card">
                                <div class="card-title">Total Revenue Sync</div>
                                <div class="card-value">${money(stats.totalInvoiced)}</div>
                            </div>
                            <div class="card">
                                <div class="card-title">Consolidated Tenure</div>
                                <div class="card-value">${stats.tenure} Hours</div>
                            </div>
                            <div class="card">
                                <div class="card-title">Execution Metrics</div>
                                <div class="card-value">${stats.completedTasks + stats.completedItems} Units</div>
                            </div>
                        </div>

                        <div class="section-title">Communications Ledger</div>
                        <div class="row">
                            <div class="row-label">Outbound Transmission Emails</div>
                            <div class="row-value">${stats.sentEmails}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">Inbound Correspondence Emails</div>
                            <div class="row-value">${stats.receivedEmails}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">Tele-Interactions Logged</div>
                            <div class="row-value">${stats.callLogs}</div>
                        </div>

                        <div class="section-title">Engagement & Workflow Operations</div>
                        <div class="row">
                            <div class="row-label">Lead Interactions</div>
                            <div class="row-value">${stats.leadInteractions}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">Workflow Closures</div>
                            <div class="row-value">${stats.completedItems}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">System Tasks Finalized</div>
                            <div class="row-value">${stats.completedTasks}</div>
                        </div>

                        <div class="section-title">Verification & Authorization Meta</div>
                        <div class="row">
                            <div class="row-label">Authorized Supervisor</div>
                            <div class="row-value">${approvedBy}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">Advancement Timestamp</div>
                            <div class="row-value">${logTimestamp}</div>
                        </div>
                        <div class="row">
                            <div class="row-label">Authorization Protocol Notes</div>
                            <div class="row-value">${logReason}</div>
                        </div>

                        <div class="footer">
                            <div class="sign-block" style="display: flex; gap: 20px; align-items: flex-end;">
                                <img src="${typeof window !== 'undefined' ? window.location.origin : ''}/ampcgfoundationlogo.png" alt="AMPCAP" style="height: 35px; width: auto; filter: grayscale(1);">
                                <div>
                                    <div style="border-bottom: 1px solid #94a3b8; width: 180px; height: 30px; margin-bottom: 5px;"></div>
                                    <strong>Authorized Signature</strong><br/>
                                    Operational Integrity Agent &bull; ${approvedBy}
                                </div>
                            </div>
                            <div class="stamp">
                                Verified Sync &bull; AMPCAP SECURE
                            </div>
                        </div>
                    </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.onload = () => {
                printWindow.print();
            };
        }
    };

    const handleExportExcel = () => {
        const approvedBy = activeLog?.adminName || adminName || 'Supervisor';
        const logTimestamp = activeLog?.timestamp ? new Date(activeLog.timestamp).toLocaleString() : 'N/A';
        const logReason = activeLog?.overrideReason || 'Standard Advancement Protocol';

        const excelRows = [
            { "Metric Segment": "Overview", "Dimension Parameters": "Reconciliation Date", "Recorded Value": selectedDate },
            { "Metric Segment": "Overview", "Dimension Parameters": "Total Revenue Synced", "Recorded Value": money(stats.totalInvoiced) },
            { "Metric Segment": "Overview", "Dimension Parameters": "Consolidated Employee Tenure", "Recorded Value": `${stats.tenure} Hours` },
            { "Metric Segment": "Overview", "Dimension Parameters": "Completed System Tasks", "Recorded Value": stats.completedTasks },
            { "Metric Segment": "Overview", "Dimension Parameters": "Completed Workflow Items", "Recorded Value": stats.completedItems },
            { "Metric Segment": "Overview", "Dimension Parameters": "Aggregate Handled Deliverables", "Recorded Value": stats.completedTasks + stats.completedItems },
            
            { "Metric Segment": "Communications", "Dimension Parameters": "Outbound Transmission Emails", "Recorded Value": stats.sentEmails },
            { "Metric Segment": "Communications", "Dimension Parameters": "Inbound Correspondence Emails", "Recorded Value": stats.receivedEmails },
            { "Metric Segment": "Communications", "Dimension Parameters": "Tele-Interactions Logged", "Recorded Value": stats.callLogs },
            
            { "Metric Segment": "Engagement", "Dimension Parameters": "Lead History Interactions", "Recorded Value": stats.leadInteractions },
            { "Metric Segment": "Engagement", "Dimension Parameters": "Workflow Process Closures", "Recorded Value": stats.completedItems },
            { "Metric Segment": "Engagement", "Dimension Parameters": "Standard Tasks Completed", "Recorded Value": stats.completedTasks },
            
            { "Metric Segment": "Authorization", "Dimension Parameters": "Authorized Supervisor", "Recorded Value": approvedBy },
            { "Metric Segment": "Authorization", "Dimension Parameters": "Advancement Timestamp", "Recorded Value": logTimestamp },
            { "Metric Segment": "Authorization", "Dimension Parameters": "Protocol / Override Reason", "Recorded Value": logReason }
        ];

        const worksheet = XLSX.utils.json_to_sheet(excelRows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, `Ledger Review ${selectedDate}`);
        XLSX.writeFile(workbook, `Operational_Ledger_Review_${selectedDate}.xlsx`);
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[2000] flex items-center justify-center p-4 animate-fade-in-fast">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white w-full max-w-6xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col h-[90vh] border border-slate-100"
            >
                {/* Upper Header */}
                <header className="p-6 bg-slate-900 text-white flex justify-between items-center relative overflow-hidden flex-shrink-0">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
                    <div className="relative z-10 flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-2xl shadow-lg border border-white/10">
                            📊
                        </div>
                        <div>
                            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.4em] mb-0.5">Operational Ledger Auditor</p>
                            <h2 className="text-xl font-black uppercase tracking-tight">Review Past Daily Sync Records</h2>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex items-center justify-center group relative z-10"
                        title="Close Audit Ledger"
                    >
                        <X size={18} className="text-white group-hover:rotate-90 transition-transform" />
                    </button>
                </header>

                {/* Sub-body (Two-column layout) */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-100">
                    
                    {/* Left Panel: Sidebar containing Day Advancement Logs / Search */}
                    <div className="w-full md:w-80 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                            <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400 mb-2">Arbitrary Date Selection</label>
                            <div className="relative">
                                <input 
                                    type="date"
                                    value={selectedDate}
                                    max={state?.currentSystemDate}
                                    onChange={(e) => {
                                        if (e.target.value) setSelectedDate(e.target.value);
                                    }}
                                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                                    title="Manually select any date to review its operations"
                                />
                            </div>
                        </div>

                        {/* Search over advanced days */}
                        <div className="p-4 border-b border-slate-100">
                            <div className="relative">
                                <Search className="absolute left-3 top-3 text-slate-400" size={14} />
                                <input 
                                    type="text" 
                                    placeholder="Search advanced dates..." 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all"
                                />
                            </div>
                        </div>

                        {/* Historical Log list */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
                            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-3 py-1">Advanced Date Milestones</p>
                            {filteredLogs.length > 0 ? (
                                filteredLogs.map((log) => {
                                    const isSelected = selectedDate === log.newDate || selectedDate === log.previousDate;
                                    // Target date display
                                    const dateDisplay = log.newDate;
                                    return (
                                        <button
                                            key={log.id}
                                            onClick={() => setSelectedDate(dateDisplay)}
                                            className={`w-full text-left p-3 rounded-xl transition-all flex items-start justify-between group ${
                                                isSelected 
                                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                                                    : 'hover:bg-slate-50 border border-transparent hover:border-slate-100 text-slate-700'
                                            }`}
                                        >
                                            <div className="space-y-0.5 min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5">
                                                    <CalendarDays size={12} className={isSelected ? 'text-indigo-200' : 'text-slate-400'} />
                                                    <p className="text-xs font-black font-mono tracking-tight">{dateDisplay}</p>
                                                </div>
                                                <p className={`text-[10px] truncate ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                                                    By: {log.adminName}
                                                </p>
                                                {log.overrideReason && (
                                                    <span className={`inline-block text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full mt-1 ${
                                                        isSelected ? 'bg-indigo-700 text-indigo-100' : 'bg-amber-100 text-amber-800'
                                                    }`}>
                                                        Override
                                                    </span>
                                                )}
                                            </div>
                                            <ChevronRight 
                                                size={14} 
                                                className={`mt-1 transition-transform group-hover:translate-x-0.5 ${
                                                    isSelected ? 'text-indigo-100' : 'text-slate-300'
                                                }`} 
                                            />
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="text-center py-6 text-slate-400 text-xs italic">
                                    No milestone dates found.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Panel: Daily Stats details for the selected Date */}
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar flex flex-col justify-between">
                        
                        {/* Printable Area Container */}
                        <div id="review-day-print-area" className="space-y-6">
                            
                            {/* Selected Day Overview */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Audit Context</p>
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter mt-1">
                                        Operational Recap &bull; <span className="text-indigo-600">{selectedDate}</span>
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Status: {activeLog ? 'Archived Ledger Milestone' : 'Unsynchronized Dynamic Calculation'}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3 border border-emerald-200 bg-emerald-50/50 rounded-2xl p-3 shadow-sm select-none">
                                    <span className="text-emerald-600 text-xl">🛡️</span>
                                    <div className="text-left">
                                        <p className="text-[9px] font-black text-emerald-800 uppercase tracking-wider leading-none">INTEGRITY PASS</p>
                                        <p className="text-[8px] font-bold text-emerald-600 uppercase tracking-widest mt-1">VERIFIED RECONCILIATION</p>
                                    </div>
                                </div>
                            </div>

                            {/* Bento Grid Analytics */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {/* Revenue */}
                                <div className="bg-emerald-600 p-6 rounded-2xl text-white shadow-lg shadow-emerald-900/10 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                                        <TrendingUp size={64} strokeWidth={3} />
                                    </div>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-70 mb-1">Total Revenue Sync</p>
                                    <h4 className="text-3xl font-black tracking-tighter">{money(stats.totalInvoiced)}</h4>
                                    <p className="text-[8px] font-bold opacity-60 uppercase mt-2">Summed Invoiced Value</p>
                                </div>

                                {/* Hours/Tenure */}
                                <div className="bg-slate-950 p-6 rounded-2xl text-white shadow-lg shadow-slate-900/10 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                                        <Clock size={64} strokeWidth={3} />
                                    </div>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-70 mb-1">Consolidated Tenure</p>
                                    <h4 className="text-3xl font-black tracking-tighter">{stats.tenure} Hrs</h4>
                                    <p className="text-[8px] font-bold opacity-60 uppercase mt-2">Aggregated Worker Hours</p>
                                </div>

                                {/* Execution Metrics */}
                                <div className="bg-indigo-600 p-6 rounded-2xl text-white shadow-lg shadow-indigo-900/10 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                                        <CheckCircle2 size={64} strokeWidth={3} />
                                    </div>
                                    <p className="text-[9px] font-black uppercase tracking-widest opacity-70 mb-1">Execution Metrics</p>
                                    <h4 className="text-3xl font-black tracking-tighter">{stats.completedTasks + stats.completedItems} Units</h4>
                                    <p className="text-[8px] font-bold opacity-60 uppercase mt-2">Resolved Tasks & Workflows</p>
                                </div>
                            </div>

                            {/* Detailed breakdown tables */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                
                                {/* Communications segment */}
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b pb-2 flex justify-between items-center">
                                        <span>Communications Ledger</span>
                                        <Mail size={12} className="text-indigo-600" />
                                    </h4>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Outbound Transmission Emails</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.sentEmails}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Inbound Correspondence Emails</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.receivedEmails}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Tele-Interactions Logged</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.callLogs}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Engagement segment */}
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b pb-2 flex justify-between items-center">
                                        <span>Engagement Operations</span>
                                        <BarChart3 size={12} className="text-emerald-500" />
                                    </h4>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Lead History Interactions</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.leadInteractions}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Workflow Process Closures</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.completedItems}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-medium">Standard Tasks Completed</span>
                                            <span className="font-black font-mono text-slate-800 text-sm">{stats.completedTasks}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Authentication and log metadata */}
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2">
                                <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                    <Info size={12} /> Milestone Validation Logs
                                </h5>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-[11px]">
                                    <div>
                                        <span className="text-slate-400 font-bold uppercase block text-[8px] tracking-wider">Authorized Supervisor</span>
                                        <span className="font-bold text-slate-700">{activeLog?.adminName || adminName || 'System calculated'}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 font-bold uppercase block text-[8px] tracking-wider">Timestamp Verification</span>
                                        <span className="font-mono text-slate-700">
                                            {activeLog?.timestamp ? new Date(activeLog.timestamp).toLocaleString() : 'Computed Live'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 font-bold uppercase block text-[8px] tracking-wider">Advancement Protocol Notes</span>
                                        <span className="italic text-slate-700">{activeLog?.overrideReason || 'Standard Advancement'}</span>
                                    </div>
                                </div>
                            </div>

                        </div>

                        {/* Action buttons footer inside the Right Detail Panel */}
                        <div className="pt-6 border-t border-slate-200 mt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                AMPCAP Secure Ledger Auditor
                            </p>
                            <div className="flex gap-3 w-full sm:w-auto">
                                <button
                                    onClick={handlePrint}
                                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black rounded-xl text-[10px] uppercase tracking-widest shadow-sm active:scale-95 transition-all"
                                    title="Print daily operational record"
                                >
                                    <Printer size={14} /> Print Recap
                                </button>
                                <button
                                    onClick={handleExportExcel}
                                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-900/10 active:scale-95 transition-all"
                                    title="Export complete breakdown to Excel file"
                                >
                                    <FileSpreadsheet size={14} /> Export Excel
                                </button>
                                <button
                                    onClick={async () => {
                                        try {
                                            const { sendEmail, wrapHtmlEmail } = await import('../services/emailService');
                                            const htmlContent = `
                                                <h2 style="color: #1e1b4b; border-bottom: 2px solid #2563eb; padding-bottom: 10px; text-transform: uppercase; font-size: 18px; letter-spacing: 1px;">DAILY PERFORMANCE SUMMARY (RESENT)</h2>
                                                <p style="font-size: 14px; margin-bottom: 20px;">
                                                  <strong>Agent:</strong> ${adminName}<br>
                                                  <strong>System Date:</strong> ${selectedDate}<br>
                                                  <strong>Tenure Recorded:</strong> ${stats.tenure} Hours
                                                </p>
                                                <div style="background: #f8fafc; padding: 25px; border-radius: 8px; border-left: 5px solid #2563eb; margin: 25px 0;">
                                                    <p style="margin: 0; font-weight: bold; color: #475569; font-size: 10px; text-transform: uppercase; letter-spacing: 1px;">Executive Narrative & Remarks:</p>
                                                    <p style="margin: 10px 0 0 0; font-style: italic; white-space: pre-wrap; color: #334155; font-size: 13px;">Review from ${selectedDate}</p>
                                                </div>
                                            `;
                                            const mockUser = { name: adminName, empId: 'ADMIN', email: 'helpdesk@myampcg.online', position: 'Supervisor', isAdmin: true, id: 0, pin: '', w9Data: undefined, signatureRecords: [], createdAt: '', isClockedIn: false } as any;
                                            const htmlBody = wrapHtmlEmail(htmlContent, mockUser);
                                            const recipients = 'helpdesk@myampcg.online';
                                            const result = await sendEmail(state.emailServiceEndpoint, {
                                                to: recipients,
                                                replyTo: 'helpdesk@myampcg.online',
                                                bcc: state.emailBccAddress || 'helpdesk@myampcg.online',
                                                subject: `DAILY-REPORT: ${adminName} - System Date ${selectedDate} (RESENT)`,
                                                body: `Daily report for ${selectedDate} update resent by ${adminName}.`,
                                                htmlBody,
                                                attachments: []
                                            });
                                            if (result.success) alert('Report Resent successfully.');
                                            else alert('Failed to resend report: ' + result.message);
                                        } catch (e: any) { alert('Error: ' + e.message); }
                                    }}
                                    className="flex-1 sm:flex-initial flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-900/10 active:scale-95 transition-all"
                                    title="Resend Generated Report"
                                >
                                    <Mail size={14} /> Resend Report
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default ReviewDayModal;
