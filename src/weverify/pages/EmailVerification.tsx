
import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowRight, Loader2, Mail, AlertCircle, CheckCircle2, RefreshCw, Edit3 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db, auth, doc, updateDoc, serverTimestamp } from '../src/services/storage';

const EmailVerification: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  
  // Resolve target email from pendingUser, URL query param, or saved auth
  const [pendingUser, setPendingUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('wv_pending_user') || 'null');
    } catch (e) {
      return null;
    }
  });

  const queryEmail = searchParams.get('email');
  const [targetEmail, setTargetEmail] = useState<string>(
    pendingUser?.email || queryEmail || localStorage.getItem('wv_user_email') || 'helpdesk@weverify.works'
  );

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      // If user pasted a 6-digit code
      const pasted = value.replace(/\D/g, '').slice(0, 6);
      if (pasted.length === 6) {
        const split = pasted.split('');
        setCode(split);
        return;
      }
      value = value.slice(-1);
    }
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredCode = code.join('');
    
    if (enteredCode.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const effectiveEmail = targetEmail.trim().toLowerCase();

      // Verify strictly via dedicated /api/auth/verify-code endpoint
      let isVerified = false;
      let serverError = '';
      const res = await fetch("/api/auth/verify-code", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: effectiveEmail, code: enteredCode })
      });
      const data = await res.json();
      if (res.ok && (data.verified || data.success)) {
        isVerified = true;
      } else {
        serverError = data.error || 'Invalid or expired verification code.';
      }

      if (isVerified) {
        // Mark user verified in storage
        const uid = auth.currentUser?.uid || 'local-user-id';
        try {
          await updateDoc(doc(db, 'users', uid), {
            isVerified: true,
            updatedAt: serverTimestamp()
          });
        } catch (dbErr) {
          console.warn('Could not update user doc:', dbErr);
        }

        // Update localStorage
        localStorage.setItem('wv_auth', 'true');
        localStorage.setItem('wv_user_email', effectiveEmail);
        localStorage.removeItem('wv_pending_user');
        window.dispatchEvent(new Event('storage'));
        
        // Fire non-blocking welcome email
        const welcomeMessage = `Welcome to the WeVerify network!\n\nYour account (${effectiveEmail}) has been successfully verified. You can now access your dashboard to manage verifications and token allocations.\n\nDashboard: https://weverify.works/dashboard\nHelpdesk: helpdesk@weverify.works`;
        fetch("/api/email/send", {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: effectiveEmail,
            subject: "Welcome to WeVerify.works - Account Verified",
            text: welcomeMessage
          })
        }).catch(err => console.warn("Welcome email async notice:", err));

        navigate('/dashboard');
      } else {
        setError(serverError || 'Invalid verification code. Please check your email or click Resend.');
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error('Verification error:', err);
      setError(err?.message || 'Verification failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    const effectiveEmail = targetEmail.trim().toLowerCase();
    if (!effectiveEmail) {
      setError('Please provide a valid email address.');
      return;
    }

    setResendLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/auth/send-code", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: effectiveEmail,
          purpose: 'verification'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to resend verification code.');
      }

      if (pendingUser) {
        const updated = { ...pendingUser, email: effectiveEmail };
        delete updated.verificationCode;
        setPendingUser(updated);
        localStorage.setItem('wv_pending_user', JSON.stringify(updated));
      }

      setSuccessMessage(`New authentication code sent to ${effectiveEmail}. Please check your inbox or spam folder.`);
    } catch (err: any) {
      console.error('Resend error:', err);
      setError(err?.message || 'Failed to resend code. Please try again in a few moments.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 sm:p-10 max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-teal-100 shadow-md">
             <Mail className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Verify Email</h1>
          <p className="text-slate-500 font-medium text-sm">
            We've sent a 6-digit authentication code to:
          </p>
          
          {isEditingEmail ? (
            <div className="mt-3 flex items-center space-x-2">
              <input
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-teal-500 rounded-lg font-bold text-slate-900 outline-none"
                placeholder="Enter email"
              />
              <button
                type="button"
                onClick={() => {
                  setIsEditingEmail(false);
                  handleResend();
                }}
                className="px-3 py-1.5 bg-teal-600 text-white text-xs font-bold rounded-lg hover:bg-teal-700 whitespace-nowrap"
              >
                Send Code
              </button>
            </div>
          ) : (
            <div className="mt-1 flex items-center justify-center space-x-2">
              <span className="text-slate-900 font-black text-base">{targetEmail}</span>
              <button
                type="button"
                onClick={() => setIsEditingEmail(true)}
                className="text-slate-400 hover:text-teal-600 p-1 rounded transition-colors"
                title="Change email"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3 text-red-700 text-xs font-bold">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3 text-emerald-800 text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest text-center mb-3">
              Enter 6-Digit Code
            </label>
            <div className="flex justify-between gap-2">
              {code.map((digit, idx) => (
                <input
                  key={idx}
                  id={`code-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="w-12 h-14 text-center text-2xl font-black bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 outline-none transition-all text-slate-900"
                />
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-base hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-2"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              <>
                <span>Complete Verification</span>
                <ArrowRight className="w-5 h-5 text-teal-400" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            type="button"
            onClick={handleResend}
            disabled={resendLoading}
            className="inline-flex items-center space-x-1.5 text-xs font-black text-teal-600 hover:text-teal-700 uppercase tracking-wider transition-colors disabled:opacity-50"
          >
            {resendLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Sending Code...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Resend Authentication Code</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-8 flex items-center justify-center space-x-2 text-[10px] text-slate-400 font-black uppercase tracking-widest">
           <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
           <span>Secure Identity Verification Procedure</span>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
