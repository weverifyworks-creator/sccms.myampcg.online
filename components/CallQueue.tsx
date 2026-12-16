import React, { useState, useEffect } from 'react';
import { CallQueueEntry, CallLog } from '../types';

const initialCallers: CallQueueEntry[] = [];

const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

interface CallQueueProps {
    onClose: () => void;
    onAddCallLog: (log: CallLog) => void;
    callLogs: CallLog[];
    initialView?: 'queue' | 'logs';
}

const CallQueue: React.FC<CallQueueProps> = ({ onClose, onAddCallLog, callLogs, initialView = 'queue' }) => {
    const [callQueue, setCallQueue] = useState<CallQueueEntry[]>(initialCallers);
    const [activeCall, setActiveCall] = useState<CallQueueEntry | null>(null);
    const [callStartTime, setCallStartTime] = useState<Date | null>(null);
    const [callDuration, setCallDuration] = useState(0);
    const [agentNotes, setAgentNotes] = useState('');
    const [now, setNow] = useState(new Date());
    const [view, setView] = useState<'queue' | 'logs'>(initialView);

    useEffect(() => {
        const queueTimer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(queueTimer);
    }, []);

    useEffect(() => {
        let callTimer: ReturnType<typeof setInterval>;
        if (activeCall && callStartTime) {
            callTimer = setInterval(() => {
                setCallDuration(Math.floor((new Date().getTime() - callStartTime.getTime()) / 1000));
            }, 1000);
        }
        return () => clearInterval(callTimer);
    }, [activeCall, callStartTime]);

    const handleStartCall = (caller: CallQueueEntry) => {
        setActiveCall(caller);
        setCallStartTime(new Date());
        setCallDuration(0);
    };

    const handleEndCall = () => {
        if (!activeCall) return;

        const newLog: CallLog = {
            callerName: activeCall.callerName,
            callerNumber: activeCall.callerNumber,
            callReason: activeCall.callReason,
            duration: formatDuration(callDuration),
            notes: agentNotes || 'No notes added.',
            timestamp: new Date().toISOString()
        };
        onAddCallLog(newLog);

        setCallQueue(prev => prev.filter(c => c.id !== activeCall.id));
        setActiveCall(null);
        setCallStartTime(null);
        setAgentNotes('');
    };
    
    const renderLogsView = () => {
        const totalCalls = callLogs.length;
        const totalSeconds = callLogs.reduce((acc, log) => {
            const parts = log.duration.split(':').map(Number);
            if (parts.length === 2) {
                return acc + (parts[0] * 60) + parts[1];
            }
            return acc;
        }, 0);
        const totalDurationFormatted = formatDuration(totalSeconds);

        return (
            <>
                <header className="p-4 border-b flex justify-between items-center bg-gray-50">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Call Log History</h1>
                        <button onClick={() => setView('queue')} className="text-sm text-blue-600 hover:underline">
                            &larr; Back to Live Queue
                        </button>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
                </header>
                <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                     <div className="bg-white p-4 rounded-lg mb-6 flex justify-around text-center border shadow-sm">
                        <div>
                            <p className="text-sm text-gray-700">Total Calls</p>
                            <p className="text-2xl font-bold text-gray-800">{totalCalls}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-700">Total Call Time</p>
                            <p className="text-2xl font-bold text-gray-800">{totalDurationFormatted}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                    {callLogs.length > 0 ? (
                    callLogs.map((log, index) => (
                        <div key={index} className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                        <div className="flex justify-between items-start">
                            <div>
                            <h3 className="text-lg font-bold text-gray-800">{log.callerName}</h3>
                            <p className="text-sm text-gray-700">{log.callerNumber}</p>
                            </div>
                            <div className="text-right text-sm">
                            <p className="font-semibold">{log.timestamp}</p>
                            <p className="text-gray-700">Duration: {log.duration}</p>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 italic mt-2">Reason: {log.callReason}</p>
                        <div className="mt-3 pt-3 border-t">
                            <h4 className="font-semibold text-gray-700">Agent Notes:</h4>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap mt-1">{log.notes}</p>
                        </div>
                        </div>
                    ))
                    ) : (
                    <p className="text-center text-gray-600 py-8">No call logs have been recorded yet.</p>
                    )}
                </div>
                </div>
            </>
        );
    };
    
    const renderQueueView = () => (
        <>
             <header className="p-4 border-b flex justify-between items-center bg-gray-50">
                 <div>
                    <h1 className="text-2xl font-bold text-gray-800">Live Call Queue</h1>
                    <button onClick={() => setView('logs')} className="text-sm text-blue-600 hover:underline">
                        View Call Log History &rarr;
                    </button>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <div className="flex-1 overflow-y-auto p-6">
                 {callQueue.length > 0 ? (
                    (() => {
                        const nextCaller = callQueue[0];
                        const waitTime = Math.floor((now.getTime() - nextCaller.startTime.getTime()) / 1000);
                        return (
                            <div className="space-y-6">
                                <div className="bg-white p-6 rounded-lg border-2 border-blue-500 shadow-lg text-center">
                                    <h2 className="text-lg font-semibold text-gray-700">Next Caller in Queue</h2>
                                    <h3 className="font-bold text-3xl text-gray-800 mt-2">{nextCaller.callerName}</h3>
                                    <p className="text-lg text-gray-700">{nextCaller.callerNumber}</p>
                                    <p className="text-md text-gray-600 italic mt-2">{nextCaller.callReason}</p>
                                    <p className="text-xl font-bold text-red-600 mt-4">Wait Time: {formatDuration(waitTime)}</p>
                                    <button onClick={() => handleStartCall(nextCaller)} className="mt-6 py-3 px-10 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors text-lg">
                                        Answer Call
                                    </button>
                                </div>
                                {callQueue.length > 1 && (
                                    <div className="text-center text-gray-600">
                                        <p>{callQueue.length - 1} other call(s) waiting in queue.</p>
                                    </div>
                                )}
                            </div>
                        );
                    })()
                ) : (
                    <div className="text-center py-16">
                        <h2 className="text-xl font-semibold text-green-600">The call queue is clear!</h2>
                        <p className="text-gray-600 mt-2">No incoming calls at the moment.</p>
                    </div>
                )}
            </div>
        </>
    );

    const renderDialerView = () => {
        if (!activeCall) return null;
        return (
            <>
                <header className="p-4 border-b flex justify-between items-center bg-gray-50">
                    <h1 className="text-2xl font-bold text-gray-800">Active Call</h1>
                     <div className="text-3xl font-mono font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-lg">
                        {formatDuration(callDuration)}
                    </div>
                </header>
                 <div className="flex-1 overflow-y-auto p-6 flex flex-col">
                    <div className="text-center mb-6 border-b pb-4">
                        <h2 className="text-3xl font-bold text-gray-800">{activeCall.callerName}</h2>
                        <p className="text-lg text-gray-700 mt-1">{activeCall.callerNumber}</p>
                        <p className="text-md text-gray-600 italic mt-2">{activeCall.callReason}</p>
                    </div>
                    
                    <div className="flex-1 flex flex-col">
                         <label htmlFor="agentNotes" className="block text-gray-700 font-semibold mb-2">Agent Call Notes:</label>
                         <textarea 
                            id="agentNotes"
                            value={agentNotes}
                            onChange={(e) => setAgentNotes(e.target.value)}
                            placeholder="Start typing your notes here..."
                            className="w-full flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                    </div>

                    <button onClick={handleEndCall} className="mt-6 w-full py-4 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-colors text-lg">
                        End Call & Log
                    </button>
                 </div>
            </>
        );
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full border-t-8 border-blue-600 overflow-hidden flex flex-col max-h-[90vh]">
            {activeCall ? renderDialerView() : (view === 'queue' ? renderQueueView() : renderLogsView())}
        </div>
    );
};

export default CallQueue;