import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Shield, FileText, X, Lock, Mail } from 'lucide-react';
import JurisDraftApp from '../src/jurisdraft/App';
import { useData } from '../context/DataContext';

interface AmpcgCommandCenterProps {
  onClose: () => void;
}

const GovCorrespondenceModule: React.FC<{ domain: string }> = ({ domain }) => {
  const { state } = useData();
  
  const emails = useMemo(() => {
    if (!state) return [];
    return state.inboxEmails.filter(e => e.from.toLowerCase().includes(domain));
  }, [state, domain]);

  return (
    <div className="p-8 h-full flex flex-col bg-slate-50">
      <div className="mb-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-lg">
          <Mail className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">{domain} Correspondence</h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Secure Communication Logs</p>
        </div>
      </div>
      
      <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        {emails.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <Mail className="w-12 h-12 mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest text-sm">No correspondence found for {domain}</p>
          </div>
        ) : (
          <div className="overflow-y-auto p-4 space-y-4">
            {emails.map(email => (
              <div key={email.id} className="p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-slate-900">{email.subject}</h4>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded">
                    {new Date(email.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mb-2">From: {email.from}</p>
                <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-100 whitespace-pre-wrap">
                  {email.body}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AmpcgCommandCenter: React.FC<AmpcgCommandCenterProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'legal' | 'hud' | 'sam'>('overview');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pin, setPin] = useState('');

  return (
    <div className="fixed inset-0 z-[5000] bg-slate-900 flex flex-col">
      <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-wide">AMP LIHTC Compliance</h2>
            <p className="text-slate-400 text-xs uppercase tracking-wider">Command Center & Legal Operations</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Navigation */}
        <div className="w-64 bg-slate-900 border-r border-white/5 flex flex-col p-4">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4 px-3">Command Modules</h3>
          <button 
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all ${activeTab === 'overview' ? 'bg-teal-600/20 text-teal-400 font-bold' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Shield className="w-4 h-4" />
            <span>Overview</span>
          </button>
          
          <div className="my-2 border-t border-white/5" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 px-3 mt-4">Protected Modules</h3>
          
          <button 
            onClick={() => setActiveTab('legal')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-2 ${activeTab === 'legal' ? 'bg-teal-600/20 text-teal-400 font-bold' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <FileText className="w-4 h-4" />
            <span>Legal (JurisDraft)</span>
          </button>
          <button 
            onClick={() => setActiveTab('hud')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-2 ${activeTab === 'hud' ? 'bg-teal-600/20 text-teal-400 font-bold' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Mail className="w-4 h-4" />
            <span>HUD.gov Mail</span>
          </button>
          <button 
            onClick={() => setActiveTab('sam')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-2 ${activeTab === 'sam' ? 'bg-teal-600/20 text-teal-400 font-bold' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Mail className="w-4 h-4" />
            <span>SAM.gov Mail</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto bg-slate-900/50">
          {activeTab === 'overview' && (
            <div className="p-12 animate-fade-in-fast h-full flex flex-col items-center justify-center text-center">
                <Shield className="w-24 h-24 text-white/10 mb-6" />
                <h3 className="text-3xl font-black text-white mb-2">AMP LIHTC Compliance Operations</h3>
                <p className="text-slate-400 max-w-lg mx-auto">Select a module from the navigation to begin secure operations.</p>
            </div>
          )}
          {activeTab !== 'overview' && (
            <div className="h-full w-full bg-white animate-fade-in-fast flex flex-col items-center justify-center">
              {isUnlocked ? (
                <>
                  {activeTab === 'legal' && <JurisDraftApp />}
                  {activeTab === 'hud' && <GovCorrespondenceModule domain="hud.gov" />}
                  {activeTab === 'sam' && <GovCorrespondenceModule domain="sam.gov" />}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 text-center max-w-lg">
                  <div className="w-20 h-20 bg-red-50 rounded-[2rem] flex items-center justify-center border border-red-100 mb-8 mx-auto shadow-inner">
                    <Shield className="w-10 h-10 text-red-500" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">Secure Compliance Access</h2>
                  <p className="text-slate-500 font-medium mb-8">
                    These compliance modules contain restricted capabilities. Please enter your administrative authorization PIN to proceed.
                  </p>
                  <div className="w-full max-w-xs mx-auto space-y-4">
                    <input
                      type="password"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-center text-3xl tracking-[1em] text-slate-900 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                      placeholder="••••"
                    />
                    <button
                      onClick={() => {
                        if (pin === '7304' || pin === '2024') {
                          setIsUnlocked(true);
                          setPin('');
                        } else {
                          alert('Invalid Authorization PIN');
                          setPin('');
                        }
                      }}
                      disabled={pin.length < 4}
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl disabled:opacity-50 flex items-center justify-center space-x-2"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Unlock Module</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AmpcgCommandCenter;
