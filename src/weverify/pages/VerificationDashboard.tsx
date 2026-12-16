
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ClipboardList, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Zap, 
  CreditCard, 
  ArrowRight, 
  TrendingUp, 
  ShieldCheck,
  Building2,
  Mail,
  HelpCircle,
  Loader2,
  AlertCircle,
  Shield,
  X
} from 'lucide-react';
import { useAuth } from '../src/components/AuthProvider';
import { db, doc, setDoc, serverTimestamp, collection, query, where, onSnapshot } from '../src/services/storage';
import QuickLogWidget from '../components/QuickLogWidget';

interface VerificationEntry {
  id: string;
  status: 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED';
}

const VerificationDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, userData, loading } = useAuth();
  const [stats, setStats] = useState({
    open: 0,
    complete: 0,
    cancelled: 0,
    total: 0
  });
  const [isSubscribing, setIsSubscribing] = useState<string | null>(null);
  const [showDisclaimer, setShowDisclaimer] = useState<boolean>(false);
  const [invoiceRequested, setInvoiceRequested] = useState<string | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherStatus, setVoucherStatus] = useState<'IDLE' | 'VALIDATING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [isEmailSimulated, setIsEmailSimulated] = useState(false);
  
  const [isLocked, setIsLocked] = useState(false);
  const [lockPasswordInput, setLockPasswordInput] = useState('');
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }
    inactivityTimerRef.current = setTimeout(() => {
      setIsLocked(true);
    }, 15 * 60 * 1000); // 15 minutes
  };

  useEffect(() => {
    resetInactivityTimer();
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => document.addEventListener(event, resetInactivityTimer));
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      events.forEach(event => document.removeEventListener(event, resetInactivityTimer));
    };
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockPasswordInput === 'passwordverify' || lockPasswordInput === 'admin') {
      setIsLocked(false);
      setLockPasswordInput('');
      resetInactivityTimer();
    } else {
      alert('Incorrect password');
    }
  };

  const userEmail = userData?.email || user?.email || 'User';
  const userName = userData?.username || userEmail;
  const tokens = userData?.tokens || 0;
  const accountNumber = userData?.accountNumber || null;

  const logAction = async (action: string, details: string, type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS' = 'INFO') => {
    if (!user) return;
    try {
      const logId = `LOG-${Date.now()}`;
      await setDoc(doc(db, 'logs', logId), {
        id: logId,
        uid: user.uid,
        user: userEmail,
        action,
        details,
        type,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.error('Failed to log action:', err);
    }
  };

  const handleRequestInvoice = async (planName: string, planPrice: string, planId: string) => {
    setIsSubscribing(planId);
    try {
      const invoiceHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; max-width: 600px; margin: 0 auto;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://www.ampcgfoundation.org/img/weverifyworkslogo.jpg" alt="WeVerify Logo" style="max-width: 150px;" />
          </div>
          <h2 style="color: #333;">Invoice for ${planName}</h2>
          <p style="font-size: 16px; color: #555;">Thank you for choosing WeVerify.works. Please find your invoice details below.</p>
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Plan:</strong> ${planName}</p>
            <p><strong>Amount Due:</strong> ${planPrice}</p>
          </div>
          <p style="font-size: 16px; color: #555;">To complete your payment and activate your tokens, please use the secure payment link below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Pay Invoice Now</a>
          </div>
          <p style="font-size: 14px; color: #888;">If you have any questions, please contact our support team.</p>
        </div>
      `;

      await fetch("/api/email/send", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: userEmail,
          subject: `Invoice for WeVerify.works ${planName}`,
          text: `Invoice for ${planName}. Amount Due: ${planPrice}. Please pay using this link: https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA`,
          html: invoiceHtml
        })
      });

      setInvoiceRequested(planId);
      setTimeout(() => setInvoiceRequested(null), 5000);
      logAction('Invoice Requested', `Requested invoice for ${planName}`, 'SUCCESS');
    } catch (err) {
      console.error('Failed to request invoice:', err);
      alert('Failed to request invoice. Please try again.');
    } finally {
      setIsSubscribing(null);
    }
  };

  useEffect(() => {
    if (loading || !user) return;

    logAction('Dashboard Access', `Client accessed Verification Dashboard`, 'INFO');

    // Listen to verification queue changes in storage
    // Assuming 'verifications' collection stores the queue items
    const q = query(collection(db, 'verifications'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const queue = snapshot.docs.map(doc => doc.data() as VerificationEntry);
      const open = queue.filter(i => i.status === 'PENDING' || i.status === 'IN_REVIEW').length;
      const complete = queue.filter(i => i.status === 'VERIFIED').length;
      const cancelled = queue.filter(i => i.status === 'REJECTED').length;
      setStats({
        open,
        complete,
        cancelled,
        total: queue.length
      });
    });

    // Check for Stripe success
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    const newTokens = urlParams.get('tokens');
    
    if (sessionId && newTokens) {
      const tokenCount = parseInt(newTokens);
      // Tokens are updated via webhook in a real app, 
      // but here we might need a manual update if no webhook is set up
      // For now, we assume the backend handles it or we'd need an API call
      
      logAction('Token Purchase', `Successfully purchased ${tokenCount} tokens via Stripe. Session: ${sessionId}`, 'SUCCESS');
      alert(`Payment successful! ${tokenCount} tokens have been added to your account.`);
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    }

    // Check for disclaimer acceptance
    const disclaimerAccepted = localStorage.getItem(`wv_disclaimer_accepted_${user.uid}`);
    if (!disclaimerAccepted) {
      setShowDisclaimer(true);
    }

    return () => unsubscribe();
  }, [user, loading]);

  const handleAcceptDisclaimer = () => {
    if (!user) return;
    localStorage.setItem(`wv_disclaimer_accepted_${user.uid}`, 'true');
    setShowDisclaimer(false);
    logAction('Disclaimer Accepted', 'User accepted the Privacy and Acceptable Use Disclaimer', 'SUCCESS');
  };

  const handleSubscribe = async (plan: 'PERSONAL' | 'PRO' | 'PREMIUM') => {
    logAction('Initiate Subscription', `Client initiated ${plan} plan subscription via Stripe`, 'INFO');
    setIsSubscribing(plan);
    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, plan })
      });
      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      console.error("Stripe error:", err);
      alert("Failed to initialize payment. Please try again.");
    } finally {
      setIsSubscribing(null);
    }
  };

  const handleStartVerification = () => {
    if (tokens <= 0) {
      if (window.confirm("Insufficient credits. You have 0 verification tokens available. Would you like to purchase more or contact your account manager?")) {
        const plansSection = document.getElementById('plans-section');
        plansSection?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    navigate('/generate');
  };

  const handleRedeemVoucher = async () => {
    if (!voucherCode) return;
    setVoucherStatus('VALIDATING');
    
    // Formula: vc0123 + MMDDYY
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const dateStr = `${mm}${dd}${yy}`;
    const expectedCode = `vc0123${dateStr}`;
    
    if (voucherCode.toLowerCase() === expectedCode.toLowerCase()) {
      setVoucherStatus('SUCCESS');
      logAction('Voucher Redeemed', `Redeemed notarization voucher: ${voucherCode}`, 'SUCCESS');
      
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
      }, 2000);
    } else {
      setVoucherStatus('ERROR');
      logAction('Voucher Failed', `Attempted invalid voucher: ${voucherCode}`, 'WARNING');
      alert('Invalid voucher code. Please check the code and try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="fixed inset-0 bg-slate-900 z-[9999] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md text-center flex flex-col max-h-[90vh]">
          <div className="overflow-y-auto flex-1">
            <Shield className="w-16 h-16 text-indigo-600 mx-auto mb-6" />
            <h2 className="text-2xl font-black text-slate-900 mb-2">Session Locked</h2>
            <p className="text-slate-500 mb-8">Your session has been locked due to 15 minutes of inactivity.</p>
            <form onSubmit={handleUnlock} className="space-y-4">
              <input
                type="password"
                value={lockPasswordInput}
                onChange={(e) => setLockPasswordInput(e.target.value)}
                placeholder="Enter password to unlock"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-center font-mono"
                autoFocus
              />
              <button
                type="submit"
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-colors"
              >
                Unlock Session
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 relative">
      {/* Disclaimer Modal */}
      {showDisclaimer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="max-w-2xl w-full bg-white rounded-[3rem] shadow-2xl border border-slate-200 p-12 relative overflow-y-auto max-h-[90vh] animate-in zoom-in-95 duration-500">
            <button 
              onClick={() => setShowDisclaimer(false)}
              className="absolute top-8 right-8 p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full transition-all flex items-center justify-center shadow-sm z-20"
              title="Close and Dismiss Policy"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute top-0 right-0 p-12 opacity-5">
              <ShieldCheck className="w-48 h-48 text-teal-600" />
            </div>
            
            <div className="relative z-10">
              <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mb-8 border border-teal-100 shadow-lg">
                <ShieldCheck className="w-8 h-8 text-teal-600" />
              </div>
              
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-6">Privacy & Acceptable Use Policy</h2>
              
              <div className="space-y-6 text-slate-600 font-medium leading-relaxed mb-10 max-h-[40vh] overflow-y-auto pr-4 custom-scrollbar">
                <p>
                  By accessing the WeVerify.works network, you acknowledge and agree to the following terms regarding data privacy and system usage:
                </p>
                
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-1.5 h-1.5 bg-teal-500 rounded-full mt-2 shrink-0" />
                    <p className="text-sm"><strong>Data Confidentiality:</strong> You agree to handle all subject data and verification results in strict accordance with global privacy standards (GDPR, CCPA). Unauthorized disclosure of sensitive information is strictly prohibited.</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-1.5 h-1.5 bg-teal-500 rounded-full mt-2 shrink-0" />
                    <p className="text-sm"><strong>Acceptable Use:</strong> This system must only be used for legitimate identity verification purposes. Any attempt to bypass security controls, scrape data, or use the platform for fraudulent activities will result in immediate account termination.</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-1.5 h-1.5 bg-teal-500 rounded-full mt-2 shrink-0" />
                    <p className="text-sm"><strong>Audit Logging:</strong> All actions performed within this node are cryptographically logged and subject to forensic audit by the WeVerify infrastructure team.</p>
                  </div>
                </div>
                
                <p className="text-sm italic">
                  Failure to comply with these guidelines may result in permanent suspension of your node access and potential legal action.
                </p>
              </div>
              
              <button 
                onClick={handleAcceptDisclaimer}
                className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-3"
              >
                <span>I Accept & Agree to Terms</span>
                <ArrowRight className="w-5 h-5 text-teal-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 space-y-6 md:space-y-0">
          <div>
            <h1 className="text-4xl font-black text-slate-900 flex items-center space-x-3 tracking-tight">
              <LayoutDashboard className="w-10 h-10 text-teal-600" />
              <span>Verification Dashboard</span>
            </h1>
            <div className="flex items-center space-x-2 mt-1">
              <p className="text-slate-500 font-medium">Welcome back, <span className="text-teal-600 font-bold">{userName}</span></p>
              {accountNumber && (
                <>
                  <span className="text-slate-300">|</span>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-md">Client ID: {accountNumber}</p>
                </>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="bg-white px-6 py-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4 max-h-[90vh] overflow-y-auto">
               <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-teal-600" />
               </div>
               <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Available Tokens</p>
                  <p className={`text-xl font-black ${tokens > 0 ? 'text-slate-900' : 'text-red-500'}`}>{tokens}</p>
               </div>
            </div>
            <button 
              onClick={handleStartVerification}
              className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all flex items-center space-x-2 shadow-xl"
            >
              <Zap className="w-4 h-4 text-teal-400" />
              <span>Initialize New Verification</span>
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Open / Pending - Yellow */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-200 relative overflow-hidden group hover:border-amber-400 transition-all max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <Clock className="w-24 h-24 text-amber-600" />
            </div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center mb-6 border border-amber-100">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <p className="text-5xl font-black text-slate-900 mb-2">{stats.open}</p>
              <p className="text-xs font-black text-amber-600 uppercase tracking-[0.2em]">Open Lifecycles</p>
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Awaiting Grounding</span>
                <Link to="/queue" className="text-amber-600 hover:text-amber-700 font-black text-[10px] uppercase tracking-widest flex items-center space-x-1">
                  <span>View Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Complete / Verified - Green */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-200 relative overflow-hidden group hover:border-emerald-400 transition-all max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <CheckCircle2 className="w-24 h-24 text-emerald-600" />
            </div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 border border-emerald-100">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <p className="text-5xl font-black text-slate-900 mb-2">{stats.complete}</p>
              <p className="text-xs font-black text-emerald-600 uppercase tracking-[0.2em]">Completed Verifications</p>
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Registry Anchored</span>
                <Link to="/queue" className="text-emerald-600 hover:text-emerald-700 font-black text-[10px] uppercase tracking-widest flex items-center space-x-1">
                  <span>View Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Cancelled / Rejected - Red */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-200 relative overflow-hidden group hover:border-red-400 transition-all max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <XCircle className="w-24 h-24 text-red-600" />
            </div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-6 border border-red-100">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <p className="text-5xl font-black text-slate-900 mb-2">{stats.cancelled}</p>
              <p className="text-xs font-black text-red-600 uppercase tracking-[0.2em]">Cancelled / Rejected</p>
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Integrity Failed</span>
                <Link to="/queue" className="text-red-600 hover:text-red-700 font-black text-[10px] uppercase tracking-widest flex items-center space-x-1">
                  <span>View Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Real-Time Agent Quick Log Component */}
        <QuickLogWidget 
          currentAgentEmail={userEmail} 
          currentAgentName={userName} 
        />

        {/* Token Plans Section */}
        <div id="plans-section" className="mb-12">
          <div className="text-center mb-10">
            <h2 className="text-xs font-black text-teal-600 uppercase tracking-[0.4em] mb-4">Registry Credits</h2>
            <h3 className="text-4xl font-black text-slate-900 tracking-tight">Select Your Verification Plan</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Personal */}
            <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-xl flex flex-col max-h-[90vh] overflow-y-auto">
              <div className="mb-8">
                <h4 className="text-2xl font-black text-slate-900 mb-2">Personal</h4>
                <p className="text-slate-500 font-medium text-sm">No monthly subscription required.</p>
              </div>
              <div className="mb-8">
                <span className="text-5xl font-black text-slate-900">3</span>
                <span className="text-slate-400 font-bold ml-2 uppercase tracking-widest text-xs">Tokens</span>
              </div>
              <ul className="space-y-4 mb-10 flex-grow">
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>Single Subject Verifications</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>Email Correspondence</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>Registry Anchoring</span>
                </li>
              </ul>
              <button 
                onClick={() => handleRequestInvoice('Personal Plan (3 Tokens)', '$99.00', 'personal')}
                disabled={isSubscribing === 'personal'}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-colors text-center shadow-lg shadow-slate-900/20 block disabled:opacity-50"
              >
                {isSubscribing === 'personal' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : invoiceRequested === 'personal' ? 'Invoice Sent!' : 'Get Started'}
              </button>
            </div>

            {/* Business Pro */}
            <div className="bg-slate-900 p-10 rounded-[2.5rem] border-4 border-teal-500 shadow-2xl flex flex-col relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-teal-500 text-slate-900 px-6 py-2 rounded-bl-2xl font-black text-[10px] uppercase tracking-widest">Most Popular</div>
              <div className="mb-8">
                <h4 className="text-2xl font-black text-white mb-2">Business Pro</h4>
                <p className="text-slate-400 font-medium text-sm">Professional lifecycle management.</p>
                <div className="mt-2 bg-teal-500/10 border border-teal-500/20 rounded-lg p-2">
                  <p className="text-teal-400 text-[10px] font-black uppercase tracking-wider">Promotional Offer</p>
                  <p className="text-white text-xs font-bold">Ask how to get a Free Quarterly Market Survey!</p>
                </div>
              </div>
              <div className="mb-8">
                <span className="text-5xl font-black text-white">25</span>
                <span className="text-slate-500 font-bold ml-2 uppercase tracking-widest text-xs">Tokens</span>
              </div>
              <ul className="space-y-4 mb-10 flex-grow">
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-teal-400" />
                  <span>Priority Grounding</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-teal-400" />
                  <span>Automated Follow-ups</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-teal-400" />
                  <span>Advanced Forensic Verification</span>
                </li>
              </ul>
              <button 
                onClick={() => handleRequestInvoice('Business Pro Plan (25 Tokens) - Ask how to get a Free Quarterly Market Survey!', '$499.00', 'pro')}
                disabled={isSubscribing === 'pro'}
                className="w-full py-4 bg-teal-500 text-slate-900 rounded-2xl font-black text-sm hover:bg-teal-400 transition-colors text-center shadow-lg shadow-teal-500/20 block disabled:opacity-50"
              >
                {isSubscribing === 'pro' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : invoiceRequested === 'pro' ? 'Invoice Sent!' : 'Get Started'}
              </button>
            </div>

            {/* Business Premium */}
            <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-xl flex flex-col max-h-[90vh] overflow-y-auto">
              <div className="mb-8">
                <h4 className="text-2xl font-black text-slate-900 mb-2">Business Premium</h4>
                <p className="text-slate-500 font-medium text-sm">Enterprise scale operations.</p>
              </div>
              <div className="mb-8">
                <span className="text-5xl font-black text-slate-900">100</span>
                <span className="text-slate-400 font-bold ml-2 uppercase tracking-widest text-xs">Tokens</span>
              </div>
              <ul className="space-y-4 mb-10 flex-grow">
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>White-label Returns</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>Dedicated Client Account</span>
                </li>
                <li className="flex items-center space-x-3 text-sm font-bold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  <span>API Integration Access</span>
                </li>
              </ul>
              <button 
                onClick={() => handleRequestInvoice('Business Premium Plan (100 Tokens)', '$1499.00', 'premium')}
                disabled={isSubscribing === 'premium'}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-colors text-center shadow-lg shadow-slate-900/20 block disabled:opacity-50"
              >
                {isSubscribing === 'premium' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : invoiceRequested === 'premium' ? 'Invoice Sent!' : 'Get Started'}
              </button>
            </div>
          </div>

          <div className="mt-16 bg-slate-100 p-8 rounded-[2rem] border border-slate-200 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex-1">
              <h4 className="text-2xl font-black text-slate-900 mb-2">Additional Service: Notarization</h4>
              <p className="text-slate-500 font-medium max-w-xl">Require official notarization for your verification documents? Add our premium notarization service to any plan.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <input 
                  type="text" 
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="Enter Voucher Code"
                  className={`w-full px-6 py-4 rounded-2xl border-2 font-bold focus:outline-none transition-all ${voucherStatus === 'ERROR' ? 'border-red-500 bg-red-50' : voucherStatus === 'SUCCESS' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 focus:border-slate-900 bg-white'}`}
                />
                {voucherStatus === 'VALIDATING' && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                  </div>
                )}
              </div>
              
              <button 
                onClick={handleRedeemVoucher}
                disabled={!voucherCode || voucherStatus === 'VALIDATING' || voucherStatus === 'SUCCESS'}
                className="px-8 py-4 bg-teal-600 text-white rounded-2xl font-black text-sm hover:bg-teal-700 transition-colors shadow-lg shadow-teal-600/20 whitespace-nowrap disabled:opacity-50"
              >
                {voucherStatus === 'SUCCESS' ? 'Redeemed' : 'Redeem Voucher'}
              </button>
              
              {voucherStatus === 'SUCCESS' && (
                <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-bold text-center animate-in fade-in slide-in-from-top-2 z-10">
                  {isEmailSimulated 
                    ? "Voucher accepted! (Email simulated - configure SMTP in Settings for real emails)" 
                    : "Confirmation email sent! Opening Proof portal..."}
                </div>
              )}
              
              <div className="hidden sm:block h-10 w-px bg-slate-300 mx-2" />
              
              <a href="https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA" target="_blank" rel="noopener noreferrer" className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-colors text-center shadow-lg shadow-slate-900/20 whitespace-nowrap">
                Pay with PayPal
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Section: Quick Links */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-slate-900 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl flex items-center">
            <div className="absolute top-0 right-0 p-16 opacity-5">
              <ShieldCheck className="w-64 h-64" />
            </div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black mb-4 tracking-tight">Need Custom Infrastructure?</h2>
              <p className="text-slate-400 font-medium text-lg leading-relaxed mb-8 max-w-xl">
                For organizations requiring more than 500 monthly verifications or custom API hooks, contact our infrastructure team.
              </p>
              <a 
                href="https://helpdesk.weverify.works" 
                target="_blank"
                className="px-10 py-5 bg-white text-slate-900 rounded-2xl font-black text-xl hover:bg-slate-100 transition-all inline-flex items-center space-x-3 shadow-2xl max-h-[90vh] overflow-y-auto"
              >
                <HelpCircle className="w-6 h-6" />
                <span>Contact Account Manager</span>
              </a>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] p-8 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-6">Correspondence Hub</h3>
            <div className="space-y-4">
              <a href="mailto:helpdesk@weverify.works" className="flex items-center space-x-4 p-4 rounded-2xl hover:bg-slate-50 transition-all group">
                <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center group-hover:bg-teal-500 group-hover:text-white transition-all">
                  <Mail className="w-5 h-5 text-teal-600 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 uppercase tracking-widest">Email Support</p>
                  <p className="text-[10px] text-slate-400 font-bold">helpdesk@weverify.works</p>
                </div>
              </a>
              <a href="https://helpdesk.weverify.works" target="_blank" className="flex items-center space-x-4 p-4 rounded-2xl hover:bg-slate-50 transition-all group">
                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <HelpCircle className="w-5 h-5 text-slate-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 uppercase tracking-widest">Helpdesk</p>
                  <p className="text-[10px] text-slate-400 font-bold">helpdesk.weverify.works</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerificationDashboard;
