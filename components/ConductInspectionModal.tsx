
import React, { useState, useMemo } from 'react';
import { User, LihtcProperty, InspectionRecord } from '../types';

interface ConductInspectionModalProps {
  onClose: () => void;
  currentUser: User;
  onSubmit?: (inspection: InspectionRecord) => void;
}

type AuditItemStatus = 'PASS' | 'FAIL' | 'NA';

interface AuditPoint {
    category: string;
    items: string[];
}

const AUDIT_MAP: AuditPoint[] = [
    {
        category: 'Safety & General',
        items: ['Smoke Detectors Operational', 'CO Detectors Operational', 'Entry Doors/Locks Secure', 'Window Locks/Screens', 'GFCI Protection (General)']
    },
    {
        category: 'Kitchen Area',
        items: ['Refrigerator/Freezer Gaskets', 'Stove/Burners Functional', 'Sink/Drain Clearance', 'Dishwasher Cycle Test', 'Countertop Integrity']
    },
    {
        category: 'Bathroom Facilities',
        items: ['Toilet Flush/Seal Integrity', 'Shower/Tub Caulk/Grout', 'Sink Hardware/Faucets', 'Ventilation Fan Operation', 'Floor Seal/Moisture Check']
    },
    {
        category: 'Environmental & Mechanical',
        items: ['HVAC Filter/Airflow', 'Lighting Fixtures/Electrical', 'Wall/Ceiling Surfaces', 'Flooring/Carpeting Status', 'Exterior/Patio Maintenance']
    }
];

const ConductInspectionModal: React.FC<ConductInspectionModalProps> = ({ onClose, currentUser, onSubmit }) => {
  const [locationAddress, setLocationAddress] = useState('');
  const [unitId, setUnitId] = useState('');
  const [inspectionType, setInspectionType] = useState<InspectionRecord['inspectionType']>('Annual');
  const [billTo, setBillTo] = useState('');
  const [narrativeNotes, setNarrativeNotes] = useState('');
  const [overallStatus, setOverallStatus] = useState<InspectionRecord['status']>('Pending');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Map of item names to their status
  const [auditResults, setAuditResults] = useState<Record<string, AuditItemStatus>>({});

  const handleUpdateAudit = (item: string, status: AuditItemStatus) => {
    setAuditResults(prev => ({ ...prev, [item]: status }));
  };

  const compiledNarrative = useMemo(() => {
    let summary = "--- AUTOMATED SITE AUDIT LEDGER ---\n";
    AUDIT_MAP.forEach(group => {
        summary += `\n[${group.category.toUpperCase()}]\n`;
        group.items.forEach(item => {
            const status = auditResults[item] || 'PENDING';
            summary += `- ${item}: ${status}\n`;
        });
    });
    summary += `\n--- EXECUTIVE SUMMARY ---\n${narrativeNotes || 'No additional notes provided.'}`;
    return summary;
  }, [auditResults, narrativeNotes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationAddress.trim() || !unitId.trim() || !billTo.trim()) {
        alert("CRITICAL: Operational Location, Unit ID, and Responsibility fields are required.");
        return;
    }

    setIsSubmitting(true);
    
    const newInspection: InspectionRecord = {
        id: `INS-${Date.now()}`,
        propertyId: 'LOCAL_SITE', // Flag as ad-hoc location
        unitId,
        inspectionType,
        inspectorName: currentUser.name,
        billTo,
        timestamp: new Date().toISOString(),
        notes: compiledNarrative,
        status: overallStatus
    };

    setTimeout(() => {
        if (typeof onSubmit === 'function') {
            onSubmit(newInspection);
        }
        alert("Inspection record generated and archived to compliance ledger.");
        onClose();
    }, 1200);
  };

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl border-t-[14px] border-indigo-600 h-[92vh] flex flex-col animate-fade-in-fast relative overflow-hidden max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b flex justify-between items-center bg-white flex-shrink-0 z-10">
        <div className="flex items-center gap-5">
            <div className="bg-indigo-600 text-white p-3 rounded-2xl font-black text-xl shadow-lg">AUDIT</div>
            <div>
                <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Site Inspection Protocol</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Compliance & Habitability Ledger v11.46</p>
            </div>
        </div>
        <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-5xl font-thin transition-colors leading-none">&times;</button>
      </header>
      
      <div className="flex-1 overflow-y-auto bg-slate-50/50 p-8 custom-scrollbar">
        <form onSubmit={handleSubmit} className="space-y-10">
            {/* CORE LOGISTICS */}
            <section className="bg-white p-8 rounded-[2rem] border-2 border-slate-100 shadow-sm space-y-6 max-h-[90vh] overflow-y-auto">
                <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.4em] border-b pb-2">Operational Logistics</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest px-1">Operational Location / Site Address*</label>
                        <input 
                            type="text" 
                            value={locationAddress} 
                            onChange={e => setLocationAddress(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                            placeholder="Full physical address or project name"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest px-1">Unit / Suite Identifier*</label>
                        <input 
                            type="text" 
                            value={unitId} 
                            onChange={e => setUnitId(e.target.value)}
                            className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none"
                            placeholder="e.g. Apt 404-B"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest px-1">Audit Classification</label>
                        <select 
                            value={inspectionType} 
                            onChange={e => setInspectionType(e.target.value as any)}
                            className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none"
                        >
                            <option>Annual</option>
                            <option>Move-in</option>
                            <option>Move-out</option>
                            <option>Special / Correction</option>
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-[9px] font-black text-indigo-600 uppercase mb-2 tracking-widest px-1">Entity Responsible / Bill To*</label>
                        <input 
                            type="text" 
                            value={billTo} 
                            onChange={e => setBillTo(e.target.value)}
                            className="w-full p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10"
                            placeholder="Property Management or Subsidized Entity"
                            required
                        />
                    </div>
                </div>
            </section>

            {/* INTERACTIVE AUDIT SHEET */}
            <section className="space-y-6">
                <div className="flex justify-between items-center px-2">
                    <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.4em]">Interactive Audit Ledger</h3>
                    <span className="text-[9px] font-bold text-slate-400 uppercase italic">Walk-through verification required</span>
                </div>

                <div className="grid grid-cols-1 gap-6">
                    {AUDIT_MAP.map((group, gIdx) => (
                        <div key={gIdx} className="bg-white p-8 rounded-[2rem] border-2 border-slate-100 shadow-sm max-h-[90vh] overflow-y-auto">
                            <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest mb-6 flex items-center gap-3">
                                <span className="w-1 h-4 bg-indigo-600 rounded-full"></span>
                                {group.category}
                            </h4>
                            <div className="space-y-4">
                                {group.items.map((item, iIdx) => (
                                    <div key={iIdx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-100">
                                        <p className="text-sm font-bold text-slate-700">{item}</p>
                                        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                                            {(['PASS', 'FAIL', 'NA'] as AuditItemStatus[]).map(s => {
                                                const isActive = auditResults[item] === s;
                                                const activeClass = 
                                                    s === 'PASS' ? 'bg-emerald-600 text-white shadow-md' :
                                                    s === 'FAIL' ? 'bg-rose-600 text-white shadow-md' :
                                                    'bg-slate-800 text-white shadow-md';
                                                
                                                return (
                                                    <button
                                                        key={s}
                                                        type="button"
                                                        onClick={() => handleUpdateAudit(item, s)}
                                                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${isActive ? activeClass : 'text-slate-400 hover:text-slate-600'}`}
                                                    >
                                                        {s}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* FINAL NARRATIVE */}
            <section className="bg-white p-8 rounded-[2rem] border-2 border-slate-100 shadow-sm space-y-6 max-h-[90vh] overflow-y-auto">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] border-b pb-2">Executive Remarks</h3>
                <textarea 
                    value={narrativeNotes}
                    onChange={e => setNarrativeNotes(e.target.value)}
                    rows={4}
                    className="w-full p-6 bg-slate-50 border border-slate-200 rounded-[1.5rem] font-medium text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 resize-none transition-all"
                    placeholder="Enter final observations, recommended repairs, or resident interview highlights..."
                />
            </section>
        </form>
      </div>

      <footer className="p-8 border-t bg-white flex flex-col md:flex-row justify-between items-center gap-6 flex-shrink-0 z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col gap-2 w-full md:w-auto">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1 text-center md:text-left">Audit Conclusion</label>
            <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl w-full">
                {(['Pending', 'Pass', 'Fail'] as const).map(s => (
                    <button 
                        key={s}
                        type="button"
                        onClick={() => setOverallStatus(s)}
                        className={`flex-1 py-3 px-6 rounded-xl font-black uppercase text-[10px] tracking-widest border-2 transition-all ${overallStatus === s ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-400 border-white hover:bg-slate-50'}`}
                    >
                        {s}
                    </button>
                ))}
            </div>
        </div>

        <div className="flex gap-4 w-full md:w-auto">
            <button onClick={onClose} className="flex-1 md:flex-none py-5 px-10 bg-slate-100 text-slate-600 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-200 active:scale-95 transition-all">Cancel</button>
            <button 
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 md:flex-none py-5 px-16 bg-indigo-600 text-white font-black rounded-2xl shadow-2xl shadow-indigo-900/30 hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3"
            >
                {isSubmitting ? (
                    <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Archiving...
                    </>
                ) : (
                    <>🚀 Commit Audit Record</>
                )}
            </button>
        </div>
      </footer>
    </div>
  );
};

export default ConductInspectionModal;
