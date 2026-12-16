import React, { useState, useMemo } from 'react';
import { AnnualBudget, AppState, Invoice, CommissionRequest, PayAdjustment, User } from '../types';
import { generateSmartBudget } from '../services/geminiService';

interface AnnualBudgetPlannerProps {
  onClose: () => void;
  budget: AnnualBudget;
  onUpdateBudget: (budget: AnnualBudget) => void;
  invoices: Invoice[];
  commissions: CommissionRequest[];
  adjustments: PayAdjustment[];
  currentUser: User;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const AnnualBudgetPlanner: React.FC<AnnualBudgetPlannerProps> = ({ onClose, budget, onUpdateBudget, invoices, commissions, adjustments, currentUser }) => {
    const [localBudget, setLocalBudget] = useState<AnnualBudget>(budget);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [activeMonthIdx, setActiveMonthIdx] = useState(new Date().getMonth());

    const handleCellChange = (catId: string, monthIdx: number, val: string) => {
        const num = parseFloat(val) || 0;
        setLocalBudget(prev => ({
            ...prev,
            categories: prev.categories.map(c => 
                c.id === catId ? { ...c, monthlyAllocations: c.monthlyAllocations.map((m, i) => i === monthIdx ? num : m) } : c
            )
        }));
    };

    const handleAiAutoFill = async () => {
        setIsAiLoading(true);
        try {
            const categoryNames = localBudget.categories.map(c => c.name);
            const projection = await generateSmartBudget(localBudget.fiscalYear, categoryNames);
            
            setLocalBudget(prev => ({
                ...prev,
                categories: prev.categories.map(cat => {
                    const projectedData = projection[cat.name] || projection[cat.id];
                    if (projectedData && Array.isArray(projectedData) && projectedData.length === 12) {
                        return { ...cat, monthlyAllocations: projectedData };
                    }
                    return cat;
                })
            }));
            alert("AI Fiscal Projection applied to the ledger. Review and commit to save.");
        } catch (error: any) {
            alert(error.message || "Failed to contact Intelligence Node.");
        } finally {
            setIsAiLoading(false);
        }
    };

    const varianceData = useMemo(() => {
        const year = budget.fiscalYear;
        const getMonthActuals = (mIdx: number) => {
            const monthStart = new Date(year, mIdx, 1);
            const monthEnd = new Date(year, mIdx + 1, 0);
            
            const monthComms = commissions.filter(c => {
                const d = new Date(c.serviceDate);
                return d >= monthStart && d <= monthEnd && (c.status === 'Approved' || c.status === 'Paid');
            });

            const monthAdjs = adjustments.filter(a => {
                const d = new Date(a.date);
                return d >= monthStart && d <= monthEnd;
            });

            const mgtActual = monthAdjs.reduce((s, a) => s + a.amount, 0);
            const socialActual = monthComms.reduce((s, c) => s + c.amount, 0);
            return { operations: 0, management: mgtActual, social_services: socialActual };
        };
        return MONTHS.map((_, i) => getMonthActuals(i));
    }, [commissions, adjustments, budget.fiscalYear]);

    const totals = useMemo(() => {
        const planned = localBudget.categories.reduce((acc, cat) => acc + cat.monthlyAllocations.reduce((s, m) => s + m, 0), 0);
        const actual = varianceData.reduce((acc, month) => acc + month.operations + month.management + month.social_services, 0);
        return { planned, actual };
    }, [localBudget, varianceData]);

    const handleSave = () => {
        onUpdateBudget({ ...localBudget, lastRevised: new Date().toISOString(), revisedBy: currentUser.name });
        alert("Annual Fiscal Plan synchronized with secure storage.");
    };

    const handleDownloadPdf = async () => {
        setIsGenerating(true);
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('annual-budget-render');
        if (input) {
            const canvas = await html2canvas(input, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'in', format: 'letter' });
            pdf.addImage(imgData, 'PNG', 0, 0, 11, 8.5);
            pdf.save(`Annual-Budget-FY${budget.fiscalYear}.pdf`);
        }
        setIsGenerating(false);
    };

    return (
        <div className="bg-slate-50 rounded-[2.5rem] shadow-2xl w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-fade-in-fast relative">
            {isAiLoading && (
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md z-[1000] flex items-center justify-center">
                    <div className="text-center space-y-6">
                        <div className="w-24 h-24 border-8 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        <p className="text-white font-black uppercase tracking-[0.4em] animate-pulse">Engaging Fiscal Intelligence...</p>
                    </div>
                </div>
            )}

            <header className="p-8 border-b bg-white flex justify-between items-center flex-shrink-0 z-20 shadow-sm">
                <div className="flex items-center gap-6">
                    <div className="bg-slate-900 text-white p-4 rounded-3xl shadow-xl font-black text-xl flex items-center justify-center w-16 h-16">FY</div>
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Annual Fiscal Strategy</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] mt-2">Fiscal Year {budget.fiscalYear} • Integrated Planning Node</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={handleAiAutoFill}
                        disabled={isAiLoading}
                        className="py-4 px-8 bg-indigo-50 text-indigo-700 font-black rounded-2xl shadow-sm hover:bg-indigo-100 transition-all uppercase tracking-widest text-[10px] flex items-center gap-2 border border-indigo-200"
                    >
                        <span>🪄</span> AI Intelligence
                    </button>
                    <button onClick={handleDownloadPdf} className="py-4 px-8 bg-slate-100 text-slate-600 font-black rounded-2xl shadow-sm hover:bg-slate-200 transition-all uppercase tracking-widest text-[10px]">
                        {isGenerating ? 'Rendering...' : '📥 Export Strategy'}
                    </button>
                    <button onClick={handleSave} className="py-4 px-10 bg-indigo-600 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-[10px]">
                        Commit Plan
                    </button>
                    <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-colors">&times;</button>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-12 bg-slate-200/50 custom-scrollbar">
                <div id="annual-budget-render" className="bg-white p-12 shadow-2xl mx-auto space-y-12 relative overflow-hidden rounded-[2rem] max-h-[90vh] overflow-y-auto" style={{ width: '10.5in', minHeight: '8in', backgroundColor: '#ffffff', color: '#000000' }}>
                    <div className="flex justify-between items-start border-b-4 border-black pb-8">
                        <div>
                            <video 
                                src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                                autoPlay 
                                loop 
                                muted 
                                playsInline
                                className="h-16 grayscale mb-4 rounded-lg" 
                            />
                            <h2 className="text-xl font-black uppercase">Board of Directors: Fiscal Projections</h2>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Audit Period: {budget.fiscalYear}</p>
                        </div>
                        <div className="text-right space-y-2">
                            <div className="p-4 bg-slate-900 text-white rounded-2xl">
                                <p className="text-[8px] font-black uppercase text-indigo-400">Authorized Annual Limit</p>
                                <p className="text-3xl font-black">{money(totals.planned)}</p>
                            </div>
                            <p className="text-[8px] font-bold text-slate-400">LAST REVISED: {new Date(localBudget.lastRevised).toLocaleString()}</p>
                        </div>
                    </div>
                    <div className="overflow-x-auto border border-black rounded-sm">
                        <table className="w-full border-collapse text-[9px]">
                            <thead>
                                <tr className="bg-slate-900 text-white uppercase font-black tracking-widest">
                                    <th className="p-3 border-r border-slate-700 text-left w-48">Category Designation</th>
                                    {MONTHS.map(m => <th key={m} className="p-3 border-r border-slate-700 text-center">{m.slice(0,3)}</th>)}
                                    <th className="p-3 text-right">Row Total</th>
                                </tr>
                            </thead>
                            <tbody className="font-bold text-black">
                                {localBudget.categories.map(cat => (
                                    <tr key={cat.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                                        <td className="p-4 border-r border-slate-200 bg-slate-50">
                                            <p className="text-[10px] font-black uppercase">{cat.name}</p>
                                            <p className="text-[7px] text-slate-400 font-medium normal-case leading-tight mt-1">{cat.description}</p>
                                        </td>
                                        {cat.monthlyAllocations.map((amt, idx) => (
                                            <td key={idx} className="p-1 border-r border-slate-200">
                                                <input 
                                                    type="number" 
                                                    value={amt} 
                                                    onChange={e => handleCellChange(cat.id, idx, e.target.value)}
                                                    className="w-full bg-transparent p-2 text-center font-mono outline-none focus:bg-indigo-50 focus:text-indigo-700"
                                                />
                                            </td>
                                        ))}
                                        <td className="p-4 text-right bg-slate-50 text-indigo-900 font-black">
                                            {money(cat.monthlyAllocations.reduce((s, m) => s + m, 0))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-slate-100 font-black uppercase text-slate-900">
                                    <td className="p-4 border-r border-slate-200 text-right">Monthly Aggregates</td>
                                    {MONTHS.map((_, i) => {
                                        const mSum = localBudget.categories.reduce((s, c) => s + c.monthlyAllocations[i], 0);
                                        return <td key={i} className="p-4 border-r border-slate-200 text-center">{money(mSum)}</td>;
                                    })}
                                    <td className="p-4 text-right bg-indigo-900 text-white text-base">
                                        {money(totals.planned)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>

            <footer className="p-6 bg-white border-t text-center text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] flex-shrink-0">
                AUTHORIZED FISCAL NODE • DATA SYNCHRONIZED VIA GOOGLE CLOUD INFRASTRUCTURE
            </footer>
        </div>
    );
};

export default AnnualBudgetPlanner;