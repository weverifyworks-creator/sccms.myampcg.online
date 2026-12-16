
import React, { useState, useMemo } from 'react';
import { User, Credential } from '../types';

interface CredentialManagerProps {
  currentUser: User;
  credentials: Credential[];
  onUpdateCredentials: (creds: Credential[]) => void;
  onClose: () => void;
}

const CredentialManager: React.FC<CredentialManagerProps> = ({ currentUser, credentials, onUpdateCredentials, onClose }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Form State
  const [formData, setFormData] = useState<Omit<Credential, 'id'>>({
    serviceName: '',
    username: '',
    password: '',
    url: '',
    notes: '',
    category: 'Other'
  });

  const handlePinVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === (currentUser.pin || '2024')) {
      setIsUnlocked(true);
      setPinError('');
    } else {
      setPinError('Access Denied: Invalid Security Identifier');
      setPinInput('');
    }
  };

  const filteredCredentials = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return credentials.filter(c => 
      c.serviceName.toLowerCase().includes(term) || 
      c.username.toLowerCase().includes(term)
    );
  }, [credentials, searchTerm]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      onUpdateCredentials(credentials.map(c => c.id === editingId ? { ...formData, id: editingId } : c));
    } else {
      onUpdateCredentials([{ ...formData, id: `cred-${Date.now()}` }, ...credentials]);
    }
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Confirm deletion of this credential record?")) {
      onUpdateCredentials(credentials.filter(c => c.id !== id));
    }
  };

  const resetForm = () => {
    setFormData({ serviceName: '', username: '', password: '', url: '', notes: '', category: 'Other' });
    setEditingId(null);
    setShowAddForm(false);
  };

  const togglePassword = (id: string) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to secure clipboard.`);
  };

  if (!isUnlocked) {
    return (
      <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl w-full max-w-sm text-center border-t-[14px] border-slate-900 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
        <div className="text-6xl mb-6">🔐</div>
        <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2">Vault Access</h3>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-10 leading-relaxed">Credential Authorization Required</p>
        <form onSubmit={handlePinVerify}>
            <input
                type="password" pattern="\d*" maxLength={4} value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                className="w-full p-5 border-2 border-slate-100 rounded-3xl text-center text-5xl tracking-[0.5em] font-mono bg-slate-50 focus:border-slate-900 focus:ring-0 outline-none transition-all shadow-inner"
                autoFocus placeholder="••••"
            />
            {pinError && <p className="text-rose-500 text-[10px] font-black uppercase tracking-widest mt-6">{pinError}</p>}
            <div className="flex justify-center gap-4 mt-12">
                <button type="button" onClick={onClose} className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all">Abort</button>
                <button type="submit" className="flex-1 py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-slate-900/30 hover:bg-black active:scale-95 transition-all">Unlock</button>
            </div>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 rounded-[3rem] shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border-t-[12px] border-slate-800 animate-fade-in-fast">
      <header className="p-8 border-b flex justify-between items-center bg-white flex-shrink-0">
        <div className="flex items-center gap-5">
            <div className="bg-slate-900 text-white p-3 rounded-2xl font-black text-lg shadow-lg">SAFE</div>
            <div>
                <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Credential Vault</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Centralized Organization Identity Manager</p>
            </div>
        </div>
        <div className="flex gap-4">
            <button onClick={() => setShowAddForm(true)} className="py-2.5 px-6 bg-indigo-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-md hover:bg-indigo-700 transition-all">+ New Credential</button>
            <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-4xl font-light leading-none transition-colors">&times;</button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
          <aside className="w-80 border-r p-6 bg-white flex flex-col gap-6 flex-shrink-0 overflow-y-auto custom-scrollbar">
              <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Filter Vault..." 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full p-3 pl-10 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" 
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
              </div>
              
              <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Storage Statistics</h4>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-500">Record Count</span>
                      <span className="font-black text-slate-800">{credentials.length}</span>
                  </div>
              </div>
          </aside>

          <main className="flex-1 p-8 overflow-y-auto bg-slate-100/50 custom-scrollbar">
              {showAddForm ? (
                  <div className="max-w-2xl mx-auto bg-white p-10 rounded-[2.5rem] shadow-xl border-2 border-slate-50 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
                      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-8 border-b pb-4">
                          {editingId ? 'Modify Credential Object' : 'Register New Credential'}
                      </h3>
                      <form onSubmit={handleSave} className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Service Designation*</label>
                                  <input value={formData.serviceName} onChange={e => setFormData({...formData, serviceName: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-xl font-bold" placeholder="e.g. Corporate Email" required />
                              </div>
                              <div>
                                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Identity / Username*</label>
                                  <input value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-xl font-bold" required />
                              </div>
                              <div>
                                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Passphrase*</label>
                                  <input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-xl font-bold" required />
                              </div>
                              <div className="col-span-2">
                                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Operational URL</label>
                                  <input value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-xl font-mono text-xs" placeholder="https://..." />
                              </div>
                          </div>
                          <div className="flex gap-4 pt-6">
                              <button type="button" onClick={resetForm} className="flex-1 py-4 bg-slate-100 text-slate-600 font-black rounded-xl uppercase text-xs">Cancel</button>
                              <button type="submit" className="flex-[2] py-4 bg-indigo-600 text-white font-black rounded-xl uppercase text-xs shadow-lg">Commit to Vault</button>
                          </div>
                      </form>
                  </div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredCredentials.map(cred => (
                          <div key={cred.id} className="bg-white p-6 rounded-[2rem] border-2 border-slate-50 shadow-sm hover:shadow-2xl transition-all group max-h-[90vh] overflow-y-auto">
                              <div className="flex justify-between items-start mb-6">
                                  <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center text-xl group-hover:bg-slate-900 group-hover:text-white transition-all">🌐</div>
                                      <div>
                                          <h4 className="font-black text-slate-800 uppercase text-sm leading-tight">{cred.serviceName}</h4>
                                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{cred.category || 'Standard Access'}</p>
                                      </div>
                                  </div>
                                  <div className="flex gap-1">
                                      <button onClick={() => { setEditingId(cred.id); setFormData(cred); setShowAddForm(true); }} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors">✏️</button>
                                      <button onClick={() => handleDelete(cred.id)} className="p-2 text-slate-300 hover:text-red-600 transition-colors">🗑️</button>
                                  </div>
                              </div>
                              
                              <div className="space-y-3">
                                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                      <div className="flex-1 truncate">
                                          <p className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Username</p>
                                          <p className="text-xs font-bold text-slate-700 truncate">{cred.username}</p>
                                      </div>
                                      <button onClick={() => copyToClipboard(cred.username, 'Username')} className="text-xs opacity-30 hover:opacity-100 transition-opacity">📋</button>
                                  </div>
                                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                      <div className="flex-1 truncate">
                                          <p className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Passphrase</p>
                                          <p className="text-xs font-mono font-bold text-slate-700 tracking-widest">
                                              {visiblePasswords[cred.id] ? cred.password : '••••••••'}
                                          </p>
                                      </div>
                                      <div className="flex gap-3">
                                          <button onClick={() => togglePassword(cred.id)} className="text-xs opacity-30 hover:opacity-100 transition-opacity">{visiblePasswords[cred.id] ? '🔒' : '👁️'}</button>
                                          <button onClick={() => copyToClipboard(cred.password, 'Password')} className="text-xs opacity-30 hover:opacity-100 transition-opacity">📋</button>
                                      </div>
                                  </div>
                              </div>
                              
                              {cred.url && (
                                  <a href={cred.url} target="_blank" rel="noopener noreferrer" className="block mt-4 text-[10px] font-black text-indigo-600 uppercase tracking-widest text-center hover:underline">
                                      Launch Service Interface ↗
                                  </a>
                              )}
                          </div>
                      ))}
                      {filteredCredentials.length === 0 && (
                          <div className="col-span-2 py-32 text-center opacity-20 grayscale flex flex-col items-center">
                              <span className="text-8xl mb-6">📂</span>
                              <p className="font-black uppercase tracking-[0.3em] text-sm">Vault Empty or Search Depleted</p>
                          </div>
                      )}
                  </div>
              )}
          </main>
      </div>
    </div>
  );
};

export default CredentialManager;
