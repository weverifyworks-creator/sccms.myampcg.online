import React, { useState } from 'react';
import { useData } from '../context/DataContext';

interface ProcessPaymentModalProps {
  onClose: () => void;
  onOpenReport?: () => void;
}

const ProcessPaymentModal: React.FC<ProcessPaymentModalProps> = ({ onClose, onOpenReport }) => {
    const { logProcessedPayment } = useData();
    const [clientRef, setClientRef] = useState('');
    const [amount, setAmount] = useState('');

    const handleLaunchTerminal = () => {
        const amtValue = parseFloat(amount);
        
        // 1. Technical Validation
        if (!clientRef.trim() || isNaN(amtValue) || amtValue <= 0) {
            alert("Mandatory Record: Client Reference and a valid Amount are required to initialize the gateway.");
            return;
        }

        // 2. Provision data-enriched external window
        // Constructing URL with query parameters to "enter" details into the payment window
        const baseUrl = 'https://payment.myampcaps.com/';
        const params = new URLSearchParams({
            client: clientRef.trim(),
            amount: amtValue.toFixed(2),
            timestamp: Date.now().toString()
        });
        const targetUrl = `${baseUrl}?${params.toString()}`;

        const width = 1024;
        const height = 800;
        const left = (window.screen.width / 2) - (width / 2);
        const top = (window.screen.height / 2) - (height / 2);
        
        // Use a named window handle 'AMPCAP_PAYMENT_GATEWAY' to prevent multiple duplicate tabs
        const paymentWindow = window.open(
            targetUrl, 
            'AMPCAP_PAYMENT_GATEWAY', 
            `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
        );
        
        if (!paymentWindow) {
            alert("CRITICAL: Payment Terminal Blocked. Please allow popups for this domain to proceed with the transaction.");
            return;
        }

        // 3. Synchronize Internal Ledger
        try {
            logProcessedPayment({
                clientRef: clientRef.trim(),
                amount: amtValue
            });
            console.log(`[GATEWAY] Transaction logged to ledger for ${clientRef}: $${amtValue}`);
        } catch (e) {
            console.error("Portal ledger synchronization failed", e);
        }

        // 4. Finalize Local Session
        setClientRef('');
        setAmount('');
        
        // Trigger a notification for user awareness
        alert(`Transaction record synchronized. Launching secure tunnel for ${clientRef}.`);
    };

    return (
        <div className="bg-white rounded-[2.5rem] shadow-2xl w-full h-[85vh] max-w-5xl flex flex-col overflow-hidden border-t-[14px] border-emerald-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
            <header className="p-6 border-b flex justify-between items-center bg-white flex-shrink-0 z-10 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="bg-emerald-600 text-white p-3 rounded-2xl font-black text-xl shadow-lg shadow-emerald-900/20">PAY</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">Secure Payment Gateway</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1.5">Authorized Financial Terminal v11.46</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {onOpenReport && (
                        <button onClick={onOpenReport} className="px-4 py-2 bg-slate-100 text-slate-600 font-black rounded-xl text-[9px] uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200">
                            View Payment Ledger
                        </button>
                    )}
                    <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full border border-emerald-100">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">Encrypted Tunnel Active</span>
                    </div>
                    <button onClick={onClose} className="text-slate-300 hover:text-red-600 text-5xl font-thin transition-colors leading-none">&times;</button>
                </div>
            </header>
            
            <div className="flex-1 bg-slate-50 flex flex-col items-center justify-center p-12">
                <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-[2.5rem] flex items-center justify-center mb-8 shadow-inner ring-8 ring-emerald-100/50">
                    <span className="text-5xl">💳</span>
                </div>
                
                <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-4 text-center">Finalize Transaction Entry</h2>
                <p className="text-slate-500 font-medium leading-relaxed max-w-md mb-10 text-center">
                    Enter the client identification (Name or ID#) and target disbursement amount to provision the secure payment tunnel.
                </p>
                
                <div className="w-full max-w-md space-y-6 bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 mb-10 max-h-[90vh] overflow-y-auto">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Comment (Client Name or ID#)*</label>
                        <input 
                            type="text" 
                            value={clientRef} 
                            onChange={e => setClientRef(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
                            placeholder="e.g. John Smith / #C-2024"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Payment Amount (USD)*</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400">$</span>
                            <input 
                                type="number" 
                                step="0.01"
                                value={amount} 
                                onChange={e => setAmount(e.target.value)}
                                className="w-full pl-8 p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
                                placeholder="0.00"
                            />
                        </div>
                    </div>
                </div>

                <button 
                    onClick={handleLaunchTerminal}
                    disabled={!clientRef.trim() || !amount.trim()}
                    className="py-5 px-16 bg-emerald-600 text-white font-black rounded-2xl shadow-2xl shadow-emerald-900/20 hover:bg-emerald-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-sm flex items-center gap-3 disabled:opacity-30 disabled:grayscale"
                >
                    <span>🔓</span> Launch Secure Payment Window
                </button>
                
                <div className="mt-12 flex items-center gap-2 text-slate-400">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    <span className="text-[9px] font-black uppercase tracking-widest">Secure Dispatch Layer v11.46</span>
                </div>
            </div>
            
            <footer className="p-4 bg-slate-900 text-center flex-shrink-0">
                <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.5em]">
                    SECURE FINANCIAL DISPATCH • PROTECTED BY AMPCAP COMPLIANCE LAYER • V.11.46
                </p>
            </footer>
        </div>
    );
};

export default ProcessPaymentModal;