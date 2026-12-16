import React, { useState } from 'react';
import { X, TrendingUp, DollarSign, PieChart, BarChart3, ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';

interface FiscalStrategyHubModalProps {
    onClose: () => void;
}

const FiscalStrategyHubModal: React.FC<FiscalStrategyHubModalProps> = ({ onClose }) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'projections' | 'allocations'>('overview');

    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-inner border border-indigo-400/30">
                        <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">Fiscal Strategy Hub</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Longitudinal Fiscal Mapping Engine</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900 flex flex-col gap-6">
                
                {/* Navigation Tabs */}
                <div className="flex gap-2 border-b border-slate-800 pb-2">
                    <button 
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'overview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                    >
                        Executive Overview
                    </button>
                    <button 
                        onClick={() => setActiveTab('projections')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'projections' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                    >
                        Q3/Q4 Projections
                    </button>
                    <button 
                        onClick={() => setActiveTab('allocations')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'allocations' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                    >
                        Capital Allocations
                    </button>
                </div>

                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
                        {/* KPI Cards */}
                        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                                <div className="flex justify-between items-start mb-2">
                                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total AUM</p>
                                    <DollarSign className="w-4 h-4 text-indigo-400" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-1">$42.5M</h3>
                                <div className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                                    <ArrowUpRight className="w-3 h-3" />
                                    <span>+5.2% YTD</span>
                                </div>
                            </div>
                            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                                <div className="flex justify-between items-start mb-2">
                                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Operating Margin</p>
                                    <Activity className="w-4 h-4 text-emerald-400" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-1">24.8%</h3>
                                <div className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                                    <ArrowUpRight className="w-3 h-3" />
                                    <span>+1.2% YTD</span>
                                </div>
                            </div>
                            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                                <div className="flex justify-between items-start mb-2">
                                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Capital Deployed</p>
                                    <PieChart className="w-4 h-4 text-purple-400" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-1">$18.2M</h3>
                                <div className="flex items-center gap-1 text-slate-400 text-xs font-medium">
                                    <span>On Target</span>
                                </div>
                            </div>
                            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                                <div className="flex justify-between items-start mb-2">
                                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Risk Exposure</p>
                                    <BarChart3 className="w-4 h-4 text-amber-400" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-1">Moderate</h3>
                                <div className="flex items-center gap-1 text-amber-400 text-xs font-medium">
                                    <ArrowDownRight className="w-3 h-3" />
                                    <span>-2.1% MoM</span>
                                </div>
                            </div>
                        </div>

                        {/* Main Chart Area (Mock) */}
                        <div className="lg:col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-6 flex flex-col min-h-[400px]">
                            <h3 className="text-lg font-semibold text-white mb-4">Revenue vs Target Trajectory</h3>
                            <div className="flex-1 border-2 border-dashed border-slate-700 rounded-lg flex items-center justify-center bg-slate-800/50">
                                <div className="text-center">
                                    <BarChart3 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                                    <p className="text-slate-400 font-medium">Interactive Chart Visualization</p>
                                    <p className="text-slate-500 text-sm mt-1">Data sync complete. Rendering engine ready.</p>
                                </div>
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 flex flex-col">
                            <h3 className="text-lg font-semibold text-white mb-4">Recent Strategic Moves</h3>
                            <div className="space-y-4 flex-1">
                                {[
                                    { title: 'Portfolio Rebalancing', date: 'Today, 09:41 AM', type: 'positive' },
                                    { title: 'Tax Liability Assessment', date: 'Yesterday, 14:22 PM', type: 'neutral' },
                                    { title: 'Capital Call: Fund IV', date: 'Mar 26, 11:00 AM', type: 'positive' },
                                    { title: 'Risk Mitigation Adjustment', date: 'Mar 24, 16:45 PM', type: 'warning' },
                                ].map((item, i) => (
                                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-700/50 transition-colors border border-transparent hover:border-slate-600">
                                        <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                                            item.type === 'positive' ? 'bg-emerald-400' :
                                            item.type === 'warning' ? 'bg-amber-400' : 'bg-indigo-400'
                                        }`} />
                                        <div>
                                            <p className="text-sm font-medium text-slate-200">{item.title}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">{item.date}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button className="w-full py-2 mt-4 text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors border border-indigo-500/30 rounded-lg hover:bg-indigo-500/10">
                                View Full Ledger
                            </button>
                        </div>
                    </div>
                )}

                {activeTab !== 'overview' && (
                    <div className="flex-1 flex items-center justify-center bg-slate-800 rounded-xl border border-slate-700 border-dashed animate-fade-in-up">
                        <div className="text-center p-8">
                            <Activity className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-white mb-2">Module Loading</h3>
                            <p className="text-slate-400 max-w-md mx-auto">
                                The {activeTab === 'projections' ? 'Q3/Q4 Projections' : 'Capital Allocations'} module is currently syncing with the master ledger. Please check back shortly.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FiscalStrategyHubModal;
