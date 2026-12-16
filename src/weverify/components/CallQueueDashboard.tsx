import React, { useState } from 'react';
import { Phone, Mail, TrendingUp, X, ChevronLeft, ChevronRight, FileText, CheckCircle2, AlertCircle, Clock, Calendar, Shield, User, Building2, MapPin } from 'lucide-react';

interface ProspectLog {
  timestamp: string;
  action: string;
  details: string;
}

interface Prospect {
  id: string;
  name?: string;
  email?: string;
  company?: string;
  status: string;
  value?: number;
  lastContact?: string;
  agentId?: string;
  createdAt?: string;
  token?: string;
  logs?: ProspectLog[];
  contactPhone?: string;
  contactPhone2?: string;
  details?: string;
  isConfirmed?: boolean;
  address?: string;
  updatedFields?: string[];
}

interface CallQueueDashboardProps {
  prospect: Prospect;
  currentIndex: number;
  totalInQueue: number;
  onNext: () => void;
  onPrevious: () => void;
  onEnd: () => void;
  onUpdateStatus: (prospectId: string, newStatus: string) => void;
  onAddNote: (prospectId: string, note: string) => void;
  onDial: (phoneNumber: string) => void;
}

export const CallQueueDashboard: React.FC<CallQueueDashboardProps> = ({
  prospect,
  currentIndex,
  totalInQueue,
  onNext,
  onPrevious,
  onEnd,
  onUpdateStatus,
  onAddNote,
  onDial
}) => {
  const [noteText, setNoteText] = useState('');

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (noteText.trim()) {
      onAddNote(prospect.id, noteText);
      setNoteText('');
    }
  };

  const statusOptions = [
    'New',
    'Contacted', 
    'Follow Up', 
    'Appointment Scheduled',
    'Closed/Not Interested', 
    'Extend Free Trial (Open Account)'
  ];

  return (
    <div className="bg-slate-50 min-h-screen p-8 animate-in fade-in duration-500">
      <div className="max-w-7xl mx-auto">
        {/* Header / Navigation */}
        <div className="flex items-center justify-between mb-8 bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2 bg-slate-100 px-4 py-2 rounded-xl">
              <Phone className="w-5 h-5 text-teal-600 animate-pulse" />
              <span className="font-black text-slate-900 tracking-widest uppercase text-sm">Active Call Queue</span>
            </div>
            <div className="text-sm font-bold text-slate-500">
              Prospect <span className="text-slate-900">{currentIndex + 1}</span> of <span className="text-slate-900">{totalInQueue}</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={onPrevious}
              disabled={currentIndex === 0}
              className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={onNext}
              disabled={currentIndex === totalInQueue - 1}
              className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="w-px h-8 bg-slate-200 mx-2"></div>
            <button
              onClick={onEnd}
              className="px-6 py-3 bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest rounded-xl hover:bg-red-100 transition-colors flex items-center space-x-2"
            >
              <X className="w-4 h-4" />
              <span>End Queue</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Prospect Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Main Info Card */}
            <div className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-bl-[100px] -z-10 opacity-50"></div>
              
              <div className="flex justify-between items-start mb-8">
                <div className="flex items-center space-x-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl flex items-center justify-center shadow-lg">
                    <User className="w-10 h-10 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">
                      {prospect.name || 'Unknown Contact'}
                    </h1>
                    <div className="flex items-center space-x-4 text-slate-500 font-medium">
                      {prospect.company && (
                        <div className="flex items-center space-x-1.5">
                          <Building2 className="w-4 h-4" />
                          <span>{prospect.company}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-1.5">
                        <div className={`w-2 h-2 rounded-full ${
                          prospect.status === 'New' ? 'bg-blue-500' :
                          prospect.status === 'Contacted' ? 'bg-amber-500' :
                          prospect.status === 'Appointment Scheduled' ? 'bg-purple-500' :
                          prospect.status === 'Extend Free Trial (Open Account)' ? 'bg-emerald-500' :
                          'bg-slate-400'
                        }`}></div>
                        <span className="uppercase tracking-widest text-[10px] font-black">{prospect.status}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center space-x-2">
                    <Phone className="w-3 h-3" />
                    <span>Contact Numbers</span>
                  </h3>
                  <div className="space-y-3">
                    {prospect.contactPhone ? (
                      <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200">
                        <span className="font-mono font-bold text-slate-700">{prospect.contactPhone}</span>
                        <button 
                          onClick={() => onDial(prospect.contactPhone!)}
                          className="p-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100 transition-colors"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-400 italic">No primary phone</div>
                    )}
                    {prospect.contactPhone2 && (
                      <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200">
                        <span className="font-mono font-bold text-slate-700">{prospect.contactPhone2}</span>
                        <button 
                          onClick={() => onDial(prospect.contactPhone2!)}
                          className="p-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100 transition-colors"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center space-x-2">
                    <Mail className="w-3 h-3" />
                    <span>Email & Location</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                        <Mail className="w-4 h-4 text-slate-400" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{prospect.email || 'No email provided'}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                        <MapPin className="w-4 h-4 text-slate-400" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{prospect.address || 'No address provided'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Updater */}
              <div className="border-t border-slate-100 pt-8">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Quick Status Update</h3>
                <div className="flex flex-wrap gap-3">
                  {statusOptions.map(status => (
                    <button
                      key={status}
                      onClick={() => onUpdateStatus(prospect.id, status)}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        prospect.status === status
                          ? 'bg-slate-900 text-white shadow-lg'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Notes Section */}
            <div className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
              <h3 className="text-lg font-black text-slate-900 tracking-tight mb-6 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-teal-500" />
                <span>Notes & Activity</span>
              </h3>
              
              <form onSubmit={handleAddNote} className="mb-8">
                <div className="relative">
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add a note about this call..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 pr-32 min-h-[100px] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!noteText.trim()}
                    className="absolute bottom-4 right-4 px-6 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Save Note
                  </button>
                </div>
              </form>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {prospect.logs && prospect.logs.length > 0 ? (
                  [...prospect.logs].reverse().map((log, index) => (
                    <div key={index} className="flex space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="mt-1">
                        {log.action.includes('Call') ? (
                          <Phone className="w-4 h-4 text-blue-500" />
                        ) : log.action.includes('Status') ? (
                          <TrendingUp className="w-4 h-4 text-emerald-500" />
                        ) : log.action.includes('Note') ? (
                          <FileText className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-xs font-black uppercase tracking-widest text-slate-700">{log.action}</span>
                          <span className="text-[10px] font-bold text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-slate-600">{log.details}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-slate-400 text-sm font-medium">
                    No activity logs yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Scripts / Quick Actions */}
          <div className="space-y-8">
            <div className="bg-slate-900 text-white rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/20 rounded-bl-full blur-2xl"></div>
              <h3 className="text-lg font-black tracking-tight mb-6 flex items-center space-x-2">
                <Shield className="w-5 h-5 text-teal-400" />
                <span>Call Script</span>
              </h3>
              
              <div className="space-y-6 text-sm text-slate-300">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-teal-400 mb-2">Introduction</h4>
                  <p className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                    "Hi, is this {prospect.name}? This is [Your Name] calling from the portal. I noticed you recently registered..."
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-teal-400 mb-2">Value Proposition</h4>
                  <p className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                    "We help businesses like {prospect.company || 'yours'} streamline their operations. Do you have 2 minutes to hear how we can help?"
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-teal-400 mb-2">Objection Handling</h4>
                  <p className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                    "I understand you're busy. When would be a better time to schedule a brief 5-minute overview?"
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
              <h3 className="text-lg font-black text-slate-900 tracking-tight mb-6 flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-purple-500" />
                <span>Next Steps</span>
              </h3>
              <div className="space-y-3">
                <button 
                  onClick={() => onUpdateStatus(prospect.id, 'Appointment Scheduled')}
                  className="w-full py-3 bg-purple-50 text-purple-700 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-purple-100 transition-colors"
                >
                  Schedule Appointment
                </button>
                <button 
                  onClick={() => onUpdateStatus(prospect.id, 'Follow Up')}
                  className="w-full py-3 bg-amber-50 text-amber-700 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-100 transition-colors"
                >
                  Set Follow Up
                </button>
                <button 
                  onClick={() => onUpdateStatus(prospect.id, 'Extend Free Trial (Open Account)')}
                  className="w-full py-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-100 transition-colors"
                >
                  Provision Account
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
