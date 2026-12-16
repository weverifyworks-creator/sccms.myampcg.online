import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Loader2, X } from 'lucide-react';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

const CheckoutForm = ({ onSuccess, amount }: { onSuccess: () => void, amount: number }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    const { error: submitError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/home`,
      },
      redirect: 'if_required',
    });

    if (submitError) {
      setError(submitError.message || 'An unexpected error occurred.');
      setIsProcessing(false);
    } else {
      setIsProcessing(false);
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      {error && <div className="text-red-500 text-sm font-medium">{error}</div>}
      <button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-2 disabled:opacity-50"
      >
        {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : `Pay $${(amount / 100).toFixed(2)}`}
      </button>
    </form>
  );
};

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number; // in cents
  description: string;
  onSuccess: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ isOpen, onClose, amount, description, onSuccess }) => {
  const [clientSecret, setClientSecret] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherStatus, setVoucherStatus] = useState<'IDLE' | 'VALIDATING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [isEmailSimulated, setIsEmailSimulated] = useState(false);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestName, setGuestName] = useState('');

  const userEmail = localStorage.getItem('wv_user_email') || localStorage.getItem('wv_admin_email') || guestEmail;
  const userName = localStorage.getItem('wv_user_name') || localStorage.getItem('wv_admin_name') || guestName || 'Guest';

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode) return;
    if (!userEmail && !guestEmail) {
      alert('Please provide an email address for confirmation.');
      return;
    }
    setVoucherStatus('VALIDATING');
    
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const dateStr = `${mm}${dd}${yy}`;
    const expectedCode = `vc0123${dateStr}`;
    
    if (voucherCode.toLowerCase() === expectedCode.toLowerCase()) {
      setVoucherStatus('SUCCESS');
      
      // Send confirmation email
      const confirmationHtml = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://ampcgfoundation.org/img/prooflogo.svg" alt="Proof Logo" style="max-width: 150px;" />
          </div>
          <h2 style="color: #0f172a; text-align: center;">Notarization Voucher Accepted</h2>
          <p>Hello ${userName},</p>
          <p>Your notarization voucher has been successfully redeemed and your request has been prioritized.</p>
          <p>You can view your proof and status at our dedicated portal:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://proof.weverify.works" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Access Proof Portal</a>
          </div>
          <p>For more information about our notary services, visit <a href="http://www.ampnotarynow.website" style="color: #0ea5e9;">www.ampnotarynow.website</a>.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b; text-align: center;">
            &copy; 2026 WeVerify Infrastructure Group. All rights reserved.
          </p>
        </div>
      `;

      const recordEmail = `Notarization_record_${userName.replace(/\s+/g, '_')}_date_${dateStr}@weverify.works`;

      try {
        const response = await fetch("/api/email/send", {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: userEmail,
            bcc: recordEmail,
            subject: `Notarization Confirmation - ${userName}`,
            text: `Your notarization voucher has been accepted. Visit https://proof.weverify.works for more info.`,
            html: confirmationHtml
          })
        });
        
        const result = await response.json();
        if (result.isSimulated) {
          setIsEmailSimulated(true);
          console.warn("Email was simulated. Preview URL:", result.previewUrl);
        } else {
          setIsEmailSimulated(false);
        }
      } catch (err) {
        console.error('Failed to send confirmation email:', err);
      }

      setTimeout(() => {
        window.open('https://proof.weverify.works', '_blank');
        onSuccess();
      }, 2000);
    } else {
      setVoucherStatus('ERROR');
      setTimeout(() => setVoucherStatus('IDLE'), 2000);
      alert('Invalid voucher code.');
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetch(`${import.meta.env.VITE_API_URL || ''}/api/create-payment-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, description }),
      })
        .then((res) => res.json())
        .then((data) => setClientSecret(data.clientSecret))
        .catch((err) => console.error('Error creating payment intent:', err));
    } else {
      setClientSecret('');
    }
  }, [isOpen, amount, description]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
        >
          <X className="w-6 h-6" />
        </button>
        <div className="text-center mb-8">
          <h3 className="text-2xl font-black text-slate-900 mb-2">Complete Payment</h3>
          <p className="text-slate-500 text-sm font-medium">{description}</p>
        </div>

        <div className="mb-8">
          <form onSubmit={handleRedeemVoucher} className="space-y-4">
            {!(localStorage.getItem('wv_user_email') || localStorage.getItem('wv_admin_email')) && (
              <div className="space-y-4">
                <input 
                  type="text" 
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-slate-900 bg-white font-bold focus:outline-none transition-all"
                  required
                />
                <input 
                  type="email" 
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Your Email"
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-slate-900 bg-white font-bold focus:outline-none transition-all"
                  required
                />
              </div>
            )}
            <div className="relative">
              <input 
                type="text" 
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Enter Voucher Code"
                className={`w-full px-4 py-3 rounded-xl border-2 font-bold focus:outline-none transition-all ${voucherStatus === 'ERROR' ? 'border-red-500 bg-red-50' : voucherStatus === 'SUCCESS' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 focus:border-slate-900 bg-white'}`}
              />
              {voucherStatus === 'VALIDATING' && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={!voucherCode || voucherStatus === 'VALIDATING' || voucherStatus === 'SUCCESS'}
              className="w-full py-3 bg-teal-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-teal-700 transition-all disabled:opacity-50"
            >
              {voucherStatus === 'SUCCESS' ? 'Voucher Accepted!' : 'Redeem Voucher'}
            </button>
            {voucherStatus === 'SUCCESS' && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm font-bold text-center animate-in fade-in slide-in-from-top-2">
                {isEmailSimulated 
                  ? "Voucher accepted! (Email simulated - configure SMTP in Settings for real emails)" 
                  : "Confirmation email sent! Opening Proof portal..."}
              </div>
            )}
          </form>
          <div className="flex items-center my-6">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">OR PAY WITH CARD</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <div className="mb-6">
            <a 
              href="https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="w-full py-4 bg-[#0070ba] text-white rounded-2xl font-black text-sm hover:bg-[#005ea6] transition-all shadow-xl flex items-center justify-center space-x-2"
            >
              <img src="https://www.paypalobjects.com/webstatic/mktg/logo/pp_cc_mark_37x23.jpg" alt="PayPal" className="h-5" />
              <span>Pay with PayPal</span>
            </a>
          </div>
        </div>
        
        {!clientSecret ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
            <CheckoutForm onSuccess={onSuccess} amount={amount} />
          </Elements>
        )}
      </div>
    </div>
  );
};
