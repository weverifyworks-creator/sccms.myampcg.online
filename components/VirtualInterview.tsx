import React, { useState } from 'react';
import { X, Video, Users, Calendar, Clock, CheckCircle, PlayCircle, Settings, ClipboardCheck, Link as LinkIcon } from 'lucide-react';

interface VirtualInterviewProps {
    onClose: () => void;
    onOpenIntake?: () => void;
}

interface InterviewSession {
    id: string;
    candidateName: string;
    role: string;
    date: string;
    time: string;
    status: 'Scheduled' | 'Completed' | 'In Progress';
}

const mockSessions: InterviewSession[] = [
    { id: 'INT-001', candidateName: 'Alice Smith', role: 'DSHS HOPWA Intake', date: '2026-03-30', time: '10:00 AM', status: 'Scheduled' },
    { id: 'INT-002', candidateName: 'Bob Johnson', role: 'Data Analyst', date: '2026-03-29', time: '02:00 PM', status: 'In Progress' },
    { id: 'INT-003', candidateName: 'Charlie Brown', role: 'Legal Assistant', date: '2026-03-28', time: '11:00 AM', status: 'Completed' },
];

const VirtualInterview: React.FC<VirtualInterviewProps> = ({ onClose, onOpenIntake }) => {
    const [sessions, setSessions] = useState<InterviewSession[]>(mockSessions);
    const [showLink, setShowLink] = useState(false);

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Completed': return <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-medium border border-emerald-500/20">Completed</span>;
            case 'In Progress': return <span className="px-2 py-1 bg-blue-500/10 text-blue-400 rounded-full text-xs font-medium border border-blue-500/20 animate-pulse">In Progress</span>;
            default: return <span className="px-2 py-1 bg-slate-500/10 text-slate-400 rounded-full text-xs font-medium border border-slate-500/20">Scheduled</span>;
        }
    };

    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-inner border border-emerald-400/30">
                        <Video className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">Virtual Interview</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Secure Video Conferencing & Assessment</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>
            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900">
                
                {showLink && (
                    <div className="mb-8 p-6 bg-indigo-900/30 border border-indigo-500/30 rounded-2xl animate-fade-in-fast">
                        <h3 className="text-lg font-black text-white mb-2 flex items-center gap-2">
                            <ClipboardCheck className="w-5 h-5 text-indigo-400" />
                            Share Client Intake Link
                        </h3>
                        <p className="text-slate-400 text-sm mb-4">Provide this link to the client to schedule their DSHS HOPWA enrollment interview.</p>
                        <div className="flex items-center gap-4">
                            <code className="flex-1 p-3 bg-slate-950 rounded-lg text-indigo-300 text-sm border border-slate-800 select-all">
                                https://weverify.works/intake/hopwa-enrollment
                            </code>
                            <button onClick={onOpenIntake} className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-black uppercase tracking-widest text-xs hover:bg-indigo-500 transition-colors">
                                Simulate Portal
                            </button>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex flex-col items-center justify-center text-center gap-2 hover:bg-slate-750 transition-colors cursor-pointer group" onClick={() => setShowLink(!showLink)}>
                        <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                            <LinkIcon className="w-8 h-8 text-emerald-400" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Generate Intake Link</h3>
                        <p className="text-sm text-slate-400">Share DSHS HOPWA enrollment link</p>
                    </div>
                                        
                    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex flex-col items-center justify-center text-center gap-2 hover:bg-slate-750 transition-colors cursor-pointer group">
                        <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                            <Calendar className="w-8 h-8 text-blue-400" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Schedule Interview</h3>
                        <p className="text-sm text-slate-400">Plan and invite candidates to a session</p>
                    </div>

                    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex flex-col items-center justify-center text-center gap-2 hover:bg-slate-750 transition-colors cursor-pointer group">
                        <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                            <Settings className="w-8 h-8 text-purple-400" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Assessment Settings</h3>
                        <p className="text-sm text-slate-400">Configure interview rubrics and templates</p>
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                    <div className="p-4 border-b border-slate-700 bg-slate-800/50 flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-slate-400" />
                            Upcoming & Recent Sessions
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-900/50 border-b border-slate-700 text-xs uppercase tracking-wider text-slate-400">
                                    <th className="p-4 font-medium">Session ID</th>
                                    <th className="p-4 font-medium">Candidate</th>
                                    <th className="p-4 font-medium">Role</th>
                                    <th className="p-4 font-medium">Date & Time</th>
                                    <th className="p-4 font-medium">Status</th>
                                    <th className="p-4 font-medium text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50">
                                {sessions.map((session) => (
                                    <tr key={session.id} className="hover:bg-slate-700/20 transition-colors">
                                        <td className="p-4 font-mono text-sm text-slate-400">{session.id}</td>
                                        <td className="p-4 font-medium text-white">{session.candidateName}</td>
                                        <td className="p-4 text-sm text-slate-300">{session.role}</td>
                                        <td className="p-4 text-sm text-slate-400 flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-slate-500" />
                                            {session.date} at {session.time}
                                        </td>
                                        <td className="p-4">
                                            {getStatusBadge(session.status)}
                                        </td>
                                        <td className="p-4 text-right">
                                            {session.status !== 'Completed' && (
                                                <button className="flex items-center justify-end gap-2 text-emerald-400 hover:text-emerald-300 transition-colors ml-auto text-sm font-medium">
                                                    <PlayCircle className="w-4 h-4" />
                                                    Join
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default VirtualInterview;
