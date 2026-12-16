import React, { useState, useEffect } from 'react';
import { 
  Users, FolderOpen, Play, CheckCircle2, Lock, 
  FileText, Clock, AlertCircle, RefreshCw
} from 'lucide-react';
import { db, collection, doc, onSnapshot, setDoc, updateDoc } from '../src/services/storage';

interface IntakeBatch {
  id: string;
  status: 'OPEN' | 'PROCESSING' | 'CLOSED';
  createdAt: string;
  closedAt?: string;
  totalApplications: number;
  processedCount: number;
}

export function ClientIntakeBatch() {
  const [currentBatch, setCurrentBatch] = useState<IntakeBatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<any[]>([]);

  useEffect(() => {
    // Listen to active batch (we can just store one document called 'current_intake_batch')
    const unsubscribe = onSnapshot(doc(db, 'system', 'current_intake_batch'), (docSnap) => {
      if (docSnap.exists()) {
        setCurrentBatch(docSnap.data() as IntakeBatch);
      } else {
        setCurrentBatch(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleOpenBatch = async () => {
    const newBatch: IntakeBatch = {
      id: `BATCH-${Math.floor(Math.random() * 1000000)}`,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      totalApplications: 0,
      processedCount: 0
    };
    await setDoc(doc(db, 'system', 'current_intake_batch'), newBatch);
  };

  const handleStartProcessing = async () => {
    if (currentBatch) {
      await updateDoc(doc(db, 'system', 'current_intake_batch'), {
        status: 'PROCESSING'
      });
    }
  };

  const handleCloseBatch = async () => {
    if (currentBatch) {
      await updateDoc(doc(db, 'system', 'current_intake_batch'), {
        status: 'CLOSED',
        closedAt: new Date().toISOString()
      });
      // Optionally we could save the closed batch to a history collection here
    }
  };

  const handleSimulateIntake = async () => {
    if (currentBatch && currentBatch.status === 'OPEN') {
      await updateDoc(doc(db, 'system', 'current_intake_batch'), {
        totalApplications: currentBatch.totalApplications + 1
      });
    }
  };

  const handleProcessNext = async () => {
    if (currentBatch && currentBatch.status === 'PROCESSING') {
      if (currentBatch.processedCount < currentBatch.totalApplications) {
        await updateDoc(doc(db, 'system', 'current_intake_batch'), {
          processedCount: currentBatch.processedCount + 1
        });
      }
    }
  };

  if (loading) return <div>Loading batch status...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center border border-indigo-100">
            <FolderOpen className="w-8 h-8 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Client Intake Batching</h3>
            <p className="text-slate-500 font-medium">Manage client application intake in controlled batches.</p>
          </div>
        </div>

        {!currentBatch || currentBatch.status === 'CLOSED' ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center">
            <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h4 className="text-lg font-bold text-slate-900 mb-2">No Active Batch</h4>
            <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
              Open a new intake batch to begin accepting client applications. 
              Only one batch can be active at a time.
            </p>
            <button
              onClick={handleOpenBatch}
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20"
            >
              Open New Batch
            </button>
            {currentBatch && currentBatch.status === 'CLOSED' && (
              <p className="mt-4 text-xs text-slate-400 font-bold uppercase tracking-widest">
                Last batch closed on {new Date(currentBatch.closedAt || '').toLocaleDateString()}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Batch ID</span>
                  <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${
                    currentBatch.status === 'OPEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {currentBatch.status}
                  </span>
                </div>
                <div className="text-xl font-black text-slate-900">{currentBatch.id}</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Applications Received</span>
                <div className="text-3xl font-black text-slate-900">{currentBatch.totalApplications}</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Processed</span>
                <div className="text-3xl font-black text-indigo-600">
                  {currentBatch.processedCount} <span className="text-sm text-slate-400">/ {currentBatch.totalApplications}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4">
              {currentBatch.status === 'OPEN' && (
                <>
                  <div className="text-center">
                    <h4 className="font-bold text-slate-900 mb-1">Batch is Open for Intake</h4>
                    <p className="text-sm text-slate-500">Clients can currently submit applications.</p>
                  </div>
                  <div className="flex space-x-4">
                    <button
                      onClick={handleSimulateIntake}
                      className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-slate-50 transition-colors flex items-center shadow-sm"
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Simulate Application
                    </button>
                    <button
                      onClick={handleStartProcessing}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20 flex items-center"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Close Intake & Process
                    </button>
                  </div>
                </>
              )}

              {currentBatch.status === 'PROCESSING' && (
                <>
                  <div className="text-center">
                    <h4 className="font-bold text-amber-600 mb-1">Processing Batch</h4>
                    <p className="text-sm text-slate-500">Intake is closed. Processing existing applications.</p>
                  </div>
                  
                  <div className="w-full max-w-md bg-white rounded-full h-4 border border-slate-200 overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full transition-all duration-500"
                      style={{ width: `${currentBatch.totalApplications > 0 ? (currentBatch.processedCount / currentBatch.totalApplications) * 100 : 0}%` }}
                    />
                  </div>

                  <div className="flex space-x-4 mt-4">
                    <button
                      onClick={handleProcessNext}
                      disabled={currentBatch.processedCount >= currentBatch.totalApplications}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Process Application
                    </button>
                    
                    <button
                      onClick={handleCloseBatch}
                      disabled={currentBatch.processedCount < currentBatch.totalApplications}
                      className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Complete Batch
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
