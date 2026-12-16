
import React, { useState, useEffect } from 'react';
import { User, StripeCard } from '../types';

interface PayrollCardModalProps {
  onClose: () => void;
  currentUser: User;
}

const PayrollCardModal: React.FC<PayrollCardModalProps> = ({ onClose, currentUser }) => {
  const [card, setCard] = useState<StripeCard | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showFullNumber, setShowFullNumber] = useState(false);

  useEffect(() => {
    // Simulate API fetch of existing card
    setIsLoading(true);
    setTimeout(() => {
        if (currentUser.stripeCardholderId) {
            setCard({
                id: 'ic_1MsKAB2eZvKYlo2C3eZ2BdvK',
                last4: '4242',
                brand: 'Visa',
                exp_month: 12,
                exp_year: 2028,
                status: 'active',
                type: 'virtual'
            });
        }
        setIsLoading(false);
    }, 800);
  }, [currentUser]);

  const handleIssueCard = () => {
    setIsLoading(true);
    // Simulate CURL call:
    // curl https://api.stripe.com/v1/issuing/cards \
    //   -u "sk_test_..." \
    //   -d cardholder=ich_... \
    //   -d currency=usd \
    //   -d type=virtual
    setTimeout(() => {
        setCard({
            id: `ic_${Math.random().toString(36).substr(2, 9)}`,
            last4: '9876',
            brand: 'Mastercard',
            exp_month: 1,
            exp_year: 2030,
            status: 'active',
            type: 'virtual'
        });
        setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="bg-white rounded-3xl shadow-2xl p-10 w-full max-w-lg border-t-[12px] border-emerald-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
      <button onClick={onClose} className="absolute top-6 right-6 text-slate-300 hover:text-red-500 text-4xl font-light transition-colors">&times;</button>
      
      <header className="mb-10 text-center">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl shadow-inner">💳</div>
        <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Corporate Payroll Card</h2>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1">Stripe Issuing Infrastructure</p>
      </header>

      {isLoading ? (
        <div className="py-20 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Synchronizing with Gateway...</p>
        </div>
      ) : card ? (
        <div className="space-y-8 animate-fade-in-fast">
            {/* Card UI */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-800 p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden group aspect-[1.58/1]">
                <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-20 -mt-20"></div>
                <div className="relative z-10 flex flex-col h-full justify-between">
                    <div className="flex justify-between items-start">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">AMPCAP Employee Direct</p>
                        <span className="text-2xl font-black italic">{card.brand}</span>
                    </div>
                    
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                             <p className="text-2xl font-mono tracking-[0.2em]">
                                {showFullNumber ? '4242 0000 1111 4242' : `•••• •••• •••• ${card.last4}`}
                             </p>
                             <button onClick={() => setShowFullNumber(!showFullNumber)} className="text-white/40 hover:text-white transition-colors">
                                {showFullNumber ? '🔒' : '👁️'}
                             </button>
                        </div>
                        <div className="flex gap-10">
                            <div>
                                <p className="text-[8px] font-black uppercase tracking-widest opacity-50">Expires</p>
                                <p className="text-sm font-mono">{card.exp_month.toString().padStart(2, '0')}/{card.exp_year.toString().slice(-2)}</p>
                            </div>
                            <div>
                                <p className="text-[8px] font-black uppercase tracking-widest opacity-50">CVV</p>
                                <p className="text-sm font-mono">{showFullNumber ? '123' : '•••'}</p>
                            </div>
                        </div>
                    </div>
                    
                    <p className="text-sm font-black uppercase tracking-widest">{currentUser.name}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Daily Limit</p>
                    <p className="text-xl font-black text-slate-800">$1,000.00</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md text-[8px] font-black uppercase tracking-widest">Active</span>
                </div>
            </div>

            <button className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] shadow-lg hover:bg-black active:scale-95 transition-all">Freeze Card Access</button>
        </div>
      ) : (
        <div className="text-center py-12 animate-fade-in-fast">
            <p className="text-slate-500 font-medium leading-relaxed mb-10 px-6">
                You do not have an active payroll card. Issue a virtual card now to receive direct payouts and manage your earnings.
            </p>
            <button 
                onClick={handleIssueCard}
                className="w-full py-5 bg-emerald-600 text-white font-black rounded-2xl shadow-xl hover:bg-emerald-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs"
            >
                Issue My Virtual Card
            </button>
        </div>
      )}

      <footer className="mt-12 pt-6 border-t border-slate-100 text-center">
          <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest italic">
              * Protected by Stripe Financial Infrastructure. Subject to terms & conditions.
          </p>
      </footer>
    </div>
  );
};

export default PayrollCardModal;
