import React, { useState } from 'react';
import { useAuth } from '../src/components/AuthProvider';
import { db, doc, updateDoc, auth } from '../src/services/storage';
import { updatePassword } from 'firebase/auth';
import { User, Lock, Save, Loader2, CheckCircle2 } from 'lucide-react';

const ProfileSettings: React.FC = () => {
  const { user, userData } = useAuth();
  const [username, setUsername] = useState(userData?.username || '');
  const [orgName, setOrgName] = useState(userData?.orgName || '');
  const [password, setPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    setMessage('');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        username,
        orgName,
        updatedAt: new Date().toISOString()
      });
      if (password) {
        await updatePassword(user, password);
      }
      setMessage('Profile updated successfully!');
    } catch (err: any) {
      console.error(err);
      setMessage(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-black text-slate-900 mb-8">Profile Settings</h1>
        
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200">
          {message && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${message.includes('success') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
              <CheckCircle2 className="w-5 h-5" />
              <p className="font-bold text-sm">{message}</p>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Email (Read Only)</label>
              <input type="text" disabled value={user?.email || ''} className="w-full p-4 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Username</label>
              <div className="relative">
                <User className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Organization / Company</label>
              <div className="relative">
                <User className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)} className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">New Password (Optional)</label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Leave blank to keep current" className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none" />
              </div>
            </div>

            <div className="pt-4">
              <button disabled={isSaving} type="submit" className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black uppercase tracking-widest shadow-lg flex justify-center items-center gap-2">
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
