import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowRight, Loader2, Key, AlertCircle, Mail, Send, CheckCircle2, RefreshCw, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, signInWithEmailAndPassword } from '../src/services/storage';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState<'code' | 'passphrase'>('code'); // Default to Authentication Code procedure
  const [emailInput, setEmailInput] = useState(() => {
    return localStorage.getItem('wv_user_email') || 'helpdesk@weverify.works';
  });
  const [passphrase, setPassphrase] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [codeSent, setCodeSent] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Auto-send code when entering code mode if not sent yet
  const handleSendAuthCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetEmail = emailInput.trim().toLowerCase();
    if (!targetEmail) {
      setError('Please enter your email address to receive an authentication code.');
      return;
    }

    setIsSendingCode(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, purpose: 'login' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to send authentication code.');
      }

      setCodeSent(true);
      setSuccessMessage(
        data.message || `Authentication code dispatched to ${targetEmail}. Please check your inbox.`
      );
      
      // Auto-focus first code input
      setTimeout(() => {
        document.getElementById('login-code-0')?.focus();
      }, 100);
    } catch (err: any) {
      console.error('Failed to send authentication code:', err);
      setError(err?.message || 'Unable to send verification code. Please check your email address and try again.');
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) {
      const pasted = value.replace(/\D/g, '').slice(0, 6);
      if (pasted.length === 6) {
        setCode(pasted.split(''));
        return;
      }
      value = value.slice(-1);
    }
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    if (value && index < 5) {
      document.getElementById(`login-code-${index + 1}`)?.focus();
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      document.getElementById(`login-code-${index - 1}`)?.focus();
    }
  };

  const handleVerifyAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredCode = code.join('');
    if (enteredCode.length !== 6) {
      setError('Please enter the complete 6-digit authentication code.');
      return;
    }

    setIsLoading(true);
    setError(null);
    const targetEmail = emailInput.trim().toLowerCase();

    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, code: enteredCode })
      });
      const data = await res.json();
      const isVerified = Boolean(res.ok && (data.verified || data.success));

      if (isVerified) {
        localStorage.setItem('wv_auth', 'true');
        localStorage.setItem('wv_user_email', targetEmail);
        window.dispatchEvent(new Event('storage'));
        navigate('/dashboard');
      } else {
        setError(data.error || 'Invalid or expired authentication code. Please check your email or click resend.');
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error('Login verification error:', err);
      setError('Authentication failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handlePassphraseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const email = emailInput.includes('@') ? emailInput.trim() : `${emailInput.trim()}@weverify.works`;
      const userCredential = await signInWithEmailAndPassword(auth, email, passphrase);
      const user = userCredential.user;

      localStorage.setItem('wv_auth', 'true');
      localStorage.setItem('wv_user_email', user.email || email);
      window.dispatchEvent(new Event('storage'));
      
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Invalid credentials. Please check your email and passphrase.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.');
      } else {
        setError('Authentication failed. Please try again.');
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 sm:p-10 animate-in fade-in slide-in-from-bottom-8 duration-700 max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-teal-100 shadow-md">
             <Key className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Client Portal</h1>
          <p className="text-slate-500 font-medium text-sm">Authenticate to the WeVerify verification registry.</p>
        </div>

        {/* Auth Mode Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => { setAuthMode('code'); setError(null); setSuccessMessage(null); }}
            className={`py-2 text-xs font-black rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
              authMode === 'code'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Send Auth Code</span>
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('passphrase'); setError(null); setSuccessMessage(null); }}
            className={`py-2 text-xs font-black rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
              authMode === 'passphrase'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Passphrase</span>
          </button>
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

        {authMode === 'code' ? (
          <div>
            {!codeSent ? (
              <form onSubmit={handleSendAuthCode} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">
                    Your Registered Email
                  </label>
                  <div className="relative">
                    <input 
                      required
                      type="email" 
                      className="w-full p-4 pl-11 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                      placeholder="e.g. helpdesk@weverify.works"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                    />
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 ml-1">
                    We will send a single-use 6-digit authentication code to this address.
                  </p>
                </div>

                <button 
                  type="submit" 
                  disabled={isSendingCode}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-base hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-2 mt-4"
                >
                  {isSendingCode ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Sending Authentication Code...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-teal-400" />
                      <span>Send Authentication Code</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndLogin} className="space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Code sent to <strong className="text-slate-900">{emailInput}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCodeSent(false)}
                      className="text-xs text-teal-600 hover:underline font-bold"
                    >
                      Change
                    </button>
                  </div>

                  <div className="flex justify-between gap-2">
                    {code.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`login-code-${idx}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleCodeChange(idx, e.target.value)}
                        onKeyDown={(e) => handleCodeKeyDown(idx, e)}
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
                      <span>Authenticate &amp; Enter Dashboard</span>
                      <ArrowRight className="w-5 h-5 text-teal-400" />
                    </>
                  )}
                </button>

                <div className="flex justify-between items-center text-xs">
                  <button
                    type="button"
                    onClick={() => handleSendAuthCode()}
                    disabled={isSendingCode}
                    className="text-teal-600 hover:text-teal-700 font-bold inline-flex items-center space-x-1"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSendingCode ? 'animate-spin' : ''}`} />
                    <span>Resend Authentication Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('passphrase')}
                    className="text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Use Passphrase Instead
                  </button>
                </div>

              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handlePassphraseLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Username / Email</label>
              <input 
                required
                type="text" 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                placeholder="Username or Email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Passphrase</label>
              <input 
                required
                type="password" 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                placeholder="••••••••••••"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-base hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-2 mt-4"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <span>Authenticate with Passphrase</span>
                  <ArrowRight className="w-5 h-5 text-teal-400" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('code');
                  handleSendAuthCode();
                }}
                className="text-xs font-bold text-teal-600 hover:text-teal-700 underline"
              >
                No Passphrase? Send Single-Use Authentication Code to Email
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 text-center space-y-4">
          <Link to="/register" className="block text-xs font-bold text-slate-400 hover:text-teal-600 uppercase tracking-widest transition-colors">
            Create Account Now
          </Link>
        </div>
        
        <div className="mt-8 flex items-center justify-center space-x-2 text-[10px] text-slate-300 font-black uppercase tracking-widest">
           <ShieldCheck className="w-3.5 h-3.5 text-teal-600/40" />
           <span>Registry Integrity Lock Active</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;