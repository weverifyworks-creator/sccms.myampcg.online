import React, { useState } from 'react';
import { Database, ShieldCheck, ArrowRight, Loader2, AlertCircle, UserPlus } from 'lucide-react';
import { User } from '../types';

interface RegistrationScreenProps {
  onRegister: (userData: any) => Promise<{ success: boolean; message: string; user?: User }>;
  onCancel: () => void;
}

const RegistrationScreen: React.FC<RegistrationScreenProps> = ({ onRegister, onCancel }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    orgName: '',
    username: '',
    email: '',
    password: '',
    plan: 'TRIAL'
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await onRegister({
        ...formData,
        role: 'client',
        position: 'Agent', // Default for now
        employmentType: 'Client',
        employmentStatus: 'Active',
        hasOnboarded: false,
        w9Completed: false,
        isVerified: false,
        tokens: formData.plan === 'TRIAL' ? 1 : 0
      });

      if (result.success) {
        setSuccess(result.message);
        // After a short delay, redirect to login
        setTimeout(() => {
          onCancel();
        }, 3000);
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-start pt-12 items-center relative py-8 px-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white rounded-[3.5rem] shadow-2xl p-12 border-t-[14px] border-teal-600 animate-fade-in-fast relative overflow-hidden">
        <button 
          onClick={onCancel}
          className="absolute top-6 left-6 text-slate-400 hover:text-slate-600 transition-colors z-20 flex items-center gap-2 text-xs font-bold uppercase tracking-widest"
        >
          ← Back
        </button>

        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-teal-100 shadow-lg">
             <UserPlus className="w-8 h-8 text-teal-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2">Create Account</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em]">Join the AMPCG & WeVerify Network</p>
        </div>

        {success ? (
          <div className="text-center space-y-6 py-10">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-4xl shadow-inner animate-bounce">✓</div>
            <h3 className="text-2xl font-black text-slate-800 uppercase">Success!</h3>
            <p className="text-slate-500 font-medium">{success}</p>
            <p className="text-xs text-slate-400 uppercase tracking-widest">Redirecting to login...</p>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-6 relative z-10">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Full Name</label>
              <input 
                required
                type="text" 
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 font-bold text-sm transition-all"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Organization</label>
              <input 
                required
                type="text" 
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 font-bold text-sm transition-all"
                placeholder="Company Name"
                value={formData.orgName}
                onChange={(e) => setFormData({...formData, orgName: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Username</label>
              <input 
                required
                type="text" 
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 font-bold text-sm transition-all"
                placeholder="jdoe_admin"
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
              />
            </div>
            
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Email Address</label>
              <input 
                required
                type="email" 
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 font-bold text-sm transition-all"
                placeholder="contact@company.com"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Service Plan</label>
              <select
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 font-bold text-sm transition-all appearance-none"
                value={formData.plan}
                onChange={(e) => setFormData({...formData, plan: e.target.value})}
              >
                <option value="TRIAL">Free Trial (1 Token)</option>
                <option value="PERSONAL">Personal Plan (3 Tokens)</option>
                <option value="PRO">Business Pro (25 Tokens)</option>
                <option value="PREMIUM">Business Premium (100 Tokens)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-2">Passphrase</label>
              <input 
                required
                type="password" 
                className="w-full px-6 py-4 border-2 border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-600 bg-slate-50 text-center tracking-[0.4em] font-black transition-all"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>

            {error && (
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 animate-shake">
                <p className="text-rose-600 text-[10px] text-center font-black uppercase tracking-widest leading-tight">{error}</p>
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full py-6 bg-teal-600 text-white font-black uppercase tracking-widest text-xs rounded-3xl shadow-2xl shadow-teal-900/30 hover:bg-teal-700 active:scale-95 transition-all disabled:bg-slate-300"
            >
              {isLoading ? 'Provisioning Identity...' : 'Create Account'}
            </button>
          </form>
        )}

        <div className="mt-12 flex items-center justify-center space-x-2 text-[10px] text-slate-300 font-black uppercase tracking-widest">
           <ShieldCheck className="w-3 h-3 text-teal-600/30" />
           <span>ISO 27001 Encrypted Pipeline</span>
        </div>
      </div>
    </div>
  );
};

export default RegistrationScreen;
