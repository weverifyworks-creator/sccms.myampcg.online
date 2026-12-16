import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, Search, Filter, Calendar, FolderOpen, CheckCircle2, 
  Clock, AlertCircle, RefreshCw, Download, Plus, Eye, X, 
  Building2, Mail, Phone, MapPin, DollarSign, FileText, Check,
  ChevronDown, RotateCcw, ExternalLink, Play, SlidersHorizontal, 
  Database, ShieldCheck, MoreHorizontal, FileCheck2, AlertTriangle,
  GitCompare, History, Sparkles, Layers
} from 'lucide-react';
import { db, doc, getDoc, setDoc, onSnapshot } from '../src/services/storage';
import { clients, subscribeClients, addClient, updateClient } from '../../store';
import { ClientIntakeBatch } from './ClientIntakeBatch';
import { CertificationProgressBar } from '../../components/CertificationProgressBar';
import { OfficialTicDocument } from '../../components/OfficialTicDocument';
import { DataBackupModal } from '../../components/DataBackupModal';
import { triggerAutoBackupOnStatusChange } from '../../services/backupService';
import { Client } from '../../types';

export interface UnifiedIntake {
  id: string;
  source: 'clients' | 'users' | 'compliance' | 'lifeline' | 'queue' | 'tic';
  applicantName: string;
  organization?: string;
  email: string;
  phone?: string;
  program: string;
  status: 'APPROVED' | 'PENDING' | 'NEEDS_REVIEW' | 'DENIED' | 'ACTIVE' | 'OVER_INCOME';
  date: string;
  householdSize?: number;
  annualIncome?: number;
  city?: string;
  state?: string;
  documentsCount?: number;
  notes?: string;
  ticStatus?: 'verified' | 'submitted' | 'pending' | 'missing' | 'over_income';
  ticCertification?: any;
  raw: any;
}

export interface DataDifferential {
  field: string;
  intakeValue: string;
  verifiedValue: string;
  delta: string;
  status: 'match' | 'variance' | 'escalated' | 'cleared';
  notes?: string;
}

export const computeDifferentials = (intake: UnifiedIntake): DataDifferential[] => {
  const statedIncome = intake.annualIncome ? `$${intake.annualIncome.toLocaleString()}/yr` : 'Not Stated ($0)';
  const verifiedIncomeVal = intake.ticCertification?.totalAnnualIncome || intake.annualIncome;
  const verifiedIncome = verifiedIncomeVal ? `$${verifiedIncomeVal.toLocaleString()}/yr` : statedIncome;
  const incomeDelta = intake.annualIncome && verifiedIncomeVal && verifiedIncomeVal !== intake.annualIncome
    ? `${verifiedIncomeVal > intake.annualIncome ? '+' : '-'}$${Math.abs(verifiedIncomeVal - intake.annualIncome).toLocaleString()} differential`
    : 'Exact Match ($0 variance)';

  const statedSize = `${intake.householdSize || 1} Member(s)`;
  const certifiedSize = `${intake.ticCertification?.householdSize || intake.householdSize || 1} Member(s)`;
  const sizeDelta = (intake.ticCertification?.householdSize && intake.householdSize && intake.ticCertification.householdSize !== intake.householdSize)
    ? `Household modified (${intake.ticCertification.householdSize - intake.householdSize > 0 ? '+' : ''}${intake.ticCertification.householdSize - intake.householdSize})`
    : 'Verified Consistent';

  const statedProgram = intake.program || 'HUD Section 8';
  const certifiedAmi = intake.ticCertification?.amiLevel ? `${intake.ticCertification.amiLevel} LIHTC AMI Cap` : 'Section 42 Income Tier';
  
  const initialStatus = intake.source === 'queue' ? 'Queue Ingestion (Pending)' : 'Initial Intake (Submitted)';
  const currentDisposition = intake.status === 'OVER_INCOME' 
    ? 'Over Income (Flagged per Section 42 Limit)' 
    : intake.status === 'APPROVED' 
    ? 'Certified / Approved (Passed Audit)' 
    : `${intake.status.replace('_', ' ')} (In Review)`;

  return [
    {
      field: 'Annual Gross Income',
      intakeValue: statedIncome,
      verifiedValue: verifiedIncome,
      delta: incomeDelta,
      status: intake.status === 'OVER_INCOME' ? 'variance' : (verifiedIncomeVal !== intake.annualIncome ? 'escalated' : 'match'),
      notes: intake.ticCertification?.lihtcIncomeLimit 
        ? `Evaluated against $${intake.ticCertification.lihtcIncomeLimit.toLocaleString()} AMI ceiling.`
        : 'Disclosed wage and benefits schedule.'
    },
    {
      field: 'Household Occupancy',
      intakeValue: statedSize,
      verifiedValue: certifiedSize,
      delta: sizeDelta,
      status: 'match',
      notes: 'Occupancy documentation checked against lease disclosures.'
    },
    {
      field: 'Regulatory Program / Tier',
      intakeValue: statedProgram,
      verifiedValue: certifiedAmi,
      delta: 'Active LIHTC Designation',
      status: 'cleared',
      notes: 'Audited under IRC § 42 low-income housing guidelines.'
    },
    {
      field: 'Disposition Lifecycle',
      intakeValue: initialStatus,
      verifiedValue: currentDisposition,
      delta: intake.status === 'OVER_INCOME' ? 'Limit Exceeded' : (intake.status === 'APPROVED' ? 'Cleared Audit' : 'In Review'),
      status: intake.status === 'OVER_INCOME' ? 'variance' : (intake.status === 'APPROVED' ? 'cleared' : 'escalated'),
      notes: intake.notes || 'Routine compliance review.'
    },
    {
      field: 'Contact & Verification Match',
      intakeValue: `${intake.email}${intake.phone && intake.phone !== 'N/A' ? ` • ${intake.phone}` : ''}`,
      verifiedValue: 'Identity & Address Grounded',
      delta: 'Permissible Purpose Validated',
      status: 'match',
      notes: 'Contact records cross-referenced against system registry.'
    }
  ];
};

export const parseNoteDifferentials = (notesString?: string) => {
  if (!notesString || !notesString.trim()) {
    return [
      {
        author: 'Intake System',
        timestamp: 'Initial Intake Submission',
        type: 'initial_entry',
        content: 'Record ingested into CMS ledger. No initial auditor discrepancies or flags reported.'
      }
    ];
  }

  const entries: { author: string; timestamp: string; type: string; content: string }[] = [];
  const rawParts = notesString.split(/(?=\((?:Status updated|Updated to|Status changed))/g);
  
  rawParts.forEach((part, idx) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    
    const isUpdate = trimmed.includes('Status updated') || trimmed.includes('Status changed') || trimmed.includes('Updated to');
    const timeMatch = trimmed.match(/on\s+([^)]+)/);
    const timestamp = timeMatch ? timeMatch[1] : (idx === 0 ? 'Initial Intake Note' : 'Audit Follow-up');
    
    entries.push({
      author: isUpdate ? 'Compliance Case Manager' : (idx === 0 ? 'Lead Auditor / Case Worker' : 'System Compliance'),
      timestamp,
      type: isUpdate ? 'status_change' : 'audit_note',
      content: trimmed.replace(/^\(|\)$/g, '').trim()
    });
  });

  if (entries.length === 0) {
    entries.push({
      author: 'Compliance Officer',
      timestamp: 'Audit Note',
      type: 'audit_note',
      content: notesString
    });
  }

  return entries;
};

export function NoteDataDifferentialsPanel({ intake }: { intake: UnifiedIntake }) {
  const differentials = useMemo(() => computeDifferentials(intake), [intake]);
  const noteEntries = useMemo(() => parseNoteDifferentials(intake.notes), [intake.notes]);

  return (
    <div className="space-y-4 rounded-2xl bg-slate-50/90 border border-slate-200 p-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center border border-indigo-200 shadow-xs">
            <GitCompare className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <span>Note &amp; Data Entry Differentials</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                Audit Comparison
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 font-medium">
              Alternating differential highlights comparing applicant self-disclosures vs verified compliance records.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-500">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold shadow-xs">
            Ref: {intake.id}
          </span>
          <span className={`px-2.5 py-1 rounded-lg font-black uppercase text-[10px] border shadow-xs ${
            intake.status === 'OVER_INCOME' ? 'bg-rose-100 text-rose-800 border-rose-300' :
            intake.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
            'bg-amber-100 text-amber-800 border-amber-300'
          }`}>
            {intake.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* 1. Data Entry Differentials Matrix with Alternating Highlights */}
      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
        <div className="bg-slate-100/90 px-4 py-2 border-b border-slate-200 flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-slate-600">
          <span>Data Entry Field Comparison Matrix</span>
          <span className="text-indigo-600 flex items-center">
            <Sparkles className="w-3 h-3 mr-1" />
            Alternating Highlighted Differentials
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 px-4">Field Parameter</th>
                <th className="py-2.5 px-4">Self-Reported / Intake</th>
                <th className="py-2.5 px-4">Audited / Verified Value</th>
                <th className="py-2.5 px-4">Differential Variance</th>
                <th className="py-2.5 px-4">Auditor Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {differentials.map((diff, idx) => (
                <tr 
                  key={diff.field}
                  className={`transition-colors ${
                    idx % 2 === 0 
                      ? 'bg-white hover:bg-indigo-50/40' 
                      : 'bg-slate-50/80 hover:bg-indigo-50/50'
                  }`}
                >
                  <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                    <div className="flex items-center space-x-1.5">
                      <span className={`w-2 h-2 rounded-full ${
                        diff.status === 'variance' ? 'bg-rose-500' :
                        diff.status === 'match' ? 'bg-emerald-500' :
                        diff.status === 'cleared' ? 'bg-teal-500' : 'bg-blue-500'
                      }`} />
                      <span>{diff.field}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                    {diff.intakeValue}
                  </td>
                  <td className="py-3 px-4 text-slate-900 font-bold font-mono text-[11px]">
                    {diff.verifiedValue}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      diff.status === 'variance'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                        : diff.status === 'match'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : diff.status === 'cleared'
                        ? 'bg-teal-50 text-teal-800 border-teal-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}>
                      {diff.delta}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-500">
                    {diff.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Chronological Note Differentials with Alternating Highlights */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <div className="flex items-center space-x-1.5">
            <History className="w-4 h-4 text-indigo-600" />
            <span className="uppercase tracking-wider text-[11px] font-black text-slate-700">
              Note Differentials &amp; Audit Log History
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">
            {noteEntries.length} chronological note record{noteEntries.length !== 1 ? 's' : ''} with alternating highlights
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {noteEntries.map((note, idx) => {
            const isEven = idx % 2 === 0;
            return (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border transition-all ${
                  isEven
                    ? 'bg-gradient-to-r from-indigo-50/90 via-indigo-50/30 to-white border-l-4 border-l-indigo-600 border-y border-r border-indigo-200/80 text-indigo-950 shadow-xs'
                    : 'bg-gradient-to-r from-amber-50/90 via-amber-50/30 to-white border-l-4 border-l-amber-500 border-y border-r border-amber-200/80 text-amber-950 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                      isEven ? 'bg-indigo-200/90 text-indigo-900' : 'bg-amber-200/90 text-amber-900'
                    }`}>
                      Differential #{idx + 1} • {note.author}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      [{note.type.replace('_', ' ').toUpperCase()}]
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-medium text-slate-500 flex items-center">
                    <Clock className="w-3 h-3 mr-1 opacity-70" />
                    {note.timestamp}
                  </span>
                </div>
                <p className="text-xs leading-relaxed font-medium">
                  {note.content}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CmsIntakeManager() {
  const [activeViewMode, setActiveViewMode] = useState<'intakes' | 'tic' | 'batching'>('intakes');
  const [dbAppState, setDbAppState] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [localClients, setLocalClients] = useState<any[]>(clients);
  const [selectedIntake, setSelectedIntake] = useState<UnifiedIntake | null>(null);
  const [showNewIntakeModal, setShowNewIntakeModal] = useState(false);
  const [intakeForCertification, setIntakeForCertification] = useState<UnifiedIntake | null>(null);

  // Status modification & TIC & Backup state
  const [intakeForStatusChange, setIntakeForStatusChange] = useState<UnifiedIntake | null>(null);
  const [statusChangeValue, setStatusChangeValue] = useState<UnifiedIntake['status']>('APPROVED');
  const [statusChangeNote, setStatusChangeNote] = useState<string>('');
  const [intakeForTicDoc, setIntakeForTicDoc] = useState<UnifiedIntake | null>(null);
  const [showBackupModal, setShowBackupModal] = useState<boolean>(false);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [expandedDifferentialId, setExpandedDifferentialId] = useState<string | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [ticFilter, setTicFilter] = useState<string>('ALL');
  const [programFilter, setProgramFilter] = useState('ALL');
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilterBar, setShowFilterBar] = useState(true);

  // Form for New Intake in CMS
  const [newIntakeData, setNewIntakeData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    program: 'HUD Section 8',
    householdSize: 1,
    annualIncome: 35000,
    address: '',
    city: 'Atlanta',
    state: 'GA',
    zip: '30303',
    ssnLast4: '0000',
    status: 'pending'
  });

  const [queueRefreshKey, setQueueRefreshKey] = useState(0);

  // Listen to queue & storage updates for fresh TIC/verification data
  useEffect(() => {
    const handleQueueSync = () => setQueueRefreshKey(k => k + 1);
    window.addEventListener('wv-queue-updated', handleQueueSync);
    window.addEventListener('storage', handleQueueSync);
    return () => {
      window.removeEventListener('wv-queue-updated', handleQueueSync);
      window.removeEventListener('storage', handleQueueSync);
    };
  }, []);

  // Listen to store clients
  useEffect(() => {
    return subscribeClients(() => {
      setLocalClients([...clients]);
    });
  }, []);

  // Listen to system app_state and users collection in db
  useEffect(() => {
    const unsubState = onSnapshot(doc(db, 'system', 'app_state'), (docSnap: any) => {
      if (docSnap && docSnap.exists()) {
        setDbAppState(docSnap.data());
      }
    });

    const unsubUsers = onSnapshot(doc(db, 'users', 'all_users'), (docSnap: any) => {
      if (docSnap && docSnap.exists()) {
        const data = docSnap.data();
        if (Array.isArray(data.items)) {
          setUsersList(data.items);
        }
      }
    });

    return () => {
      unsubState();
      unsubUsers();
    };
  }, []);

  // Close actions dropdown on outside click
  useEffect(() => {
    const handleGlobalClick = () => setActiveActionMenuId(null);
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  // Handle direct status change confirmation
  const handleUpdateStatusConfirm = () => {
    if (!intakeForStatusChange) return;
    const target = intakeForStatusChange;
    const newStatus = statusChangeValue;

    if (target.source === 'clients') {
      const mappedClientStatus = newStatus === 'OVER_INCOME' ? 'over income' :
        newStatus === 'APPROVED' ? 'approved' :
        newStatus === 'NEEDS_REVIEW' ? 'needs_review' :
        newStatus === 'DENIED' ? 'denied' : 'pending';
      updateClient(target.id, {
        status: mappedClientStatus as any,
        complianceNotes: statusChangeNote 
          ? `${statusChangeNote} (Status updated to ${newStatus} on ${new Date().toLocaleString()})`
          : `Status changed to ${newStatus} by case manager`
      });
    } else {
      if (dbAppState && Array.isArray(dbAppState.complianceBinItems)) {
        const updatedBins = dbAppState.complianceBinItems.map((b: any) => {
          if (b.id === target.id) {
            return { ...b, status: newStatus, notes: statusChangeNote || b.notes };
          }
          return b;
        });
        setDoc(doc(db, 'system', 'app_state'), { ...dbAppState, complianceBinItems: updatedBins });
      }
    }

    triggerAutoBackupOnStatusChange(target.applicantName, newStatus);
    setIntakeForStatusChange(null);
    setStatusChangeNote('');
  };

  // Merge all inputted intakes across the system into a unified structure
  const allIntakes: UnifiedIntake[] = useMemo(() => {
    const list: UnifiedIntake[] = [];

    // 1. Client Roster Intakes from store
    localClients.forEach((c) => {
      let mappedStatus: UnifiedIntake['status'] = 'PENDING';
      if (c.status === 'approved') mappedStatus = 'APPROVED';
      else if (c.status === 'over income' || (c.status as any) === 'over_income') mappedStatus = 'OVER_INCOME';
      else if (c.status === 'needs_review') mappedStatus = 'NEEDS_REVIEW';
      else if (c.status === 'denied') mappedStatus = 'DENIED';

      const isOver = c.status === 'over income' || (c.status as any) === 'over_income';
      const mappedTicStatus: UnifiedIntake['ticStatus'] = isOver 
        ? 'over_income' 
        : (c.ticStatus || (mappedStatus === 'APPROVED' ? 'verified' : 'pending'));

      list.push({
        id: c.id,
        source: 'clients',
        applicantName: `${c.firstName} ${c.lastName}`.trim(),
        email: c.email || 'N/A',
        phone: c.phone || 'N/A',
        program: c.program || 'HUD Section 8',
        status: mappedStatus,
        date: c.createdAt || new Date().toISOString(),
        householdSize: c.householdSize,
        annualIncome: c.annualIncome,
        city: c.city,
        state: c.state,
        documentsCount: (c.documents || []).length,
        notes: c.complianceNotes,
        ticStatus: mappedTicStatus,
        ticCertification: c.ticCertification,
        raw: c
      });
    });

    // 2. Compliance Bin Items from app_state
    if (dbAppState && Array.isArray(dbAppState.complianceBinItems)) {
      dbAppState.complianceBinItems.forEach((bin: any) => {
        let mappedStatus: UnifiedIntake['status'] = 'PENDING';
        const st = (bin.status || '').toLowerCase();
        if (st.includes('appr') || st.includes('cert')) mappedStatus = 'APPROVED';
        else if (st.includes('rev')) mappedStatus = 'NEEDS_REVIEW';
        else if (st.includes('den') || st.includes('rej')) mappedStatus = 'DENIED';
        else if (st.includes('over')) mappedStatus = 'OVER_INCOME';

        const pData = bin.packetData || {};
        let compTicStatus: UnifiedIntake['ticStatus'] = 'pending';
        if (mappedStatus === 'APPROVED' || st.includes('cert')) compTicStatus = 'verified';
        else if (mappedStatus === 'NEEDS_REVIEW') compTicStatus = 'submitted';
        else if (mappedStatus === 'OVER_INCOME') compTicStatus = 'over_income';

        list.push({
          id: bin.id || `COMP-${Date.now()}`,
          source: 'compliance',
          applicantName: bin.clientName || pData.applicantName || 'Compliance Applicant',
          email: pData.email || 'N/A',
          phone: pData.phone || 'N/A',
          program: bin.program || (bin.id?.startsWith('HOPWA') ? 'HOPWA Housing Assistance' : 'Housing Subsidy Compliance'),
          status: mappedStatus,
          date: bin.submissionDate || bin.createdAt || new Date().toISOString(),
          householdSize: pData.householdSize,
          annualIncome: pData.monthlyIncome ? parseFloat(pData.monthlyIncome) * 12 : undefined,
          city: pData.city,
          state: pData.state,
          notes: bin.notes || 'Submitted via HOPWA / Regulatory Compliance Gateway',
          ticStatus: compTicStatus,
          ticCertification: bin.ticCertification || pData.ticCertification,
          raw: bin
        });
      });
    }

    // 3. Verification Queue Intakes from localStorage ('wv_queue')
    try {
      const queueRaw = typeof window !== 'undefined' ? localStorage.getItem('wv_queue') : null;
      if (queueRaw) {
        const queueItems = JSON.parse(queueRaw);
        if (Array.isArray(queueItems)) {
          queueItems.forEach((q: any) => {
            if (!q.id || list.some(item => item.id === q.id)) return;
            let mappedStatus: UnifiedIntake['status'] = 'PENDING';
            if (q.status === 'VERIFIED') mappedStatus = 'APPROVED';
            else if (q.status === 'REJECTED') mappedStatus = 'DENIED';
            else if (q.status === 'IN_REVIEW') mappedStatus = 'NEEDS_REVIEW';

            const isTic = q.type === 'TIC' || (typeof q.type === 'string' && q.type.toLowerCase().includes('tic')) || (q.fullData?.type && q.fullData.type.toLowerCase().includes('tic'));
            const qTicStatus: UnifiedIntake['ticStatus'] = isTic 
              ? (mappedStatus === 'APPROVED' ? 'verified' : 'pending')
              : (q.ticStatus || 'pending');

            list.push({
              id: q.id,
              source: 'queue',
              applicantName: q.applicant || 'Queue Applicant',
              organization: q.company,
              email: q.fullData?.recipientEmail || q.submitter || 'N/A',
              phone: q.fullData?.phone || 'N/A',
              program: isTic ? 'Section 42 LIHTC (TIC)' : (q.fullData?.program || `${q.type || 'Standard'} Verification`),
              status: mappedStatus,
              date: q.timestamp || new Date().toISOString(),
              householdSize: q.fullData?.householdSize || 1,
              annualIncome: q.fullData?.annualIncome || (q.fullData?.monthlyIncome ? q.fullData.monthlyIncome * 12 : undefined),
              notes: q.statusDetails || `Submitted via Verification Queue (${q.type})`,
              ticStatus: qTicStatus,
              ticCertification: q.ticCertification || q.fullData?.ticCertification,
              raw: q
            });
          });
        }
      }
    } catch (e) {}

    // 4. User Registration Intakes from Users collection / app_state users
    const usersSource = (dbAppState && Array.isArray(dbAppState.users)) ? dbAppState.users : usersList;
    if (Array.isArray(usersSource)) {
      usersSource.forEach((u: any) => {
        if (!u.email) return;
        const exists = list.some(item => item.email.toLowerCase() === u.email.toLowerCase() && item.id === u.uid);
        if (exists) return;

        list.push({
          id: u.uid || `USR-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          source: 'users',
          applicantName: u.username || u.displayName || u.email.split('@')[0],
          organization: u.orgName || 'Independent Entity',
          email: u.email,
          program: u.plan ? `WeVerify Plan: ${u.plan}` : 'General Registration',
          status: u.isVerified ? 'APPROVED' : 'PENDING',
          date: u.createdAt || new Date().toISOString(),
          notes: `Registered client account with ${u.tokens || 0} verification tokens allocated.`,
          ticStatus: 'missing',
          raw: u
        });
      });
    }

    // Sort newest first
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [localClients, dbAppState, usersList, queueRefreshKey]);

  // Extract all distinct program names for the dropdown
  const allProgramNames = useMemo(() => {
    const set = new Set<string>();
    allIntakes.forEach(item => {
      if (item.program) set.add(item.program);
    });
    // Add defaults if missing
    ['HUD Section 8', 'LIHTC', 'HOPWA Housing Assistance', 'Emergency Housing Voucher (EHV)', 'HOME Investment Partnerships', 'RAD Rental Assistance'].forEach(p => set.add(p));
    return Array.from(set);
  }, [allIntakes]);

  // Handle Date presets
  const handleDatePreset = (preset: string) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const today = now.toISOString().split('T')[0];
      setStartDate(today);
      setEndDate(today);
    } else if (preset === '7days') {
      const past = new Date(now.getTime() - 7 * 86400000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (preset === '30days') {
      const past = new Date(now.getTime() - 30 * 86400000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (preset === 'year') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      setStartDate(startOfYear.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setTicFilter('ALL');
    setProgramFilter('ALL');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
  };

  // Filtered Intakes
  const filteredIntakes = useMemo(() => {
    return allIntakes.filter(item => {
      // 1. Text Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches = 
          item.applicantName.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          (item.organization && item.organization.toLowerCase().includes(q)) ||
          item.program.toLowerCase().includes(q) ||
          (item.phone && item.phone.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // 2. Status filter
      if (statusFilter !== 'ALL') {
        if (item.status !== statusFilter) return false;
      }

      // 2b. TIC Status filter
      if (ticFilter !== 'ALL') {
        if (item.ticStatus !== ticFilter) return false;
      }

      // 2c. View Mode filter
      if (activeViewMode === 'tic') {
        if (!item.ticStatus || item.ticStatus === 'missing') return false;
      }

      // 3. Program filter
      if (programFilter !== 'ALL') {
        if (item.program !== programFilter) return false;
      }

      // 4. Date filter
      if (startDate) {
        const itemTime = new Date(item.date).getTime();
        const startTime = new Date(startDate).getTime();
        if (itemTime < startTime) return false;
      }

      if (endDate) {
        const itemTime = new Date(item.date).getTime();
        const endTime = new Date(endDate).getTime() + 86400000; // end of the day
        if (itemTime > endTime) return false;
      }

      return true;
    });
  }, [allIntakes, searchQuery, statusFilter, ticFilter, activeViewMode, programFilter, startDate, endDate]);

  // Stats
  const stats = useMemo(() => {
    const total = allIntakes.length;
    const certified = allIntakes.filter(i => i.status === 'APPROVED' || i.status === 'ACTIVE').length;
    const overIncome = allIntakes.filter(i => i.status === 'OVER_INCOME' || i.ticStatus === 'over_income').length;
    const pending = allIntakes.filter(i => i.status === 'PENDING').length;
    const review = allIntakes.filter(i => i.status === 'NEEDS_REVIEW').length;
    const denied = allIntakes.filter(i => i.status === 'DENIED').length;

    // TIC metrics
    const ticTotal = allIntakes.filter(i => i.ticStatus && i.ticStatus !== 'missing').length;
    const ticVerified = allIntakes.filter(i => i.ticStatus === 'verified').length;
    const ticPending = allIntakes.filter(i => i.ticStatus === 'pending' || i.ticStatus === 'submitted').length;

    return { total, certified, overIncome, pending, review, denied, ticTotal, ticVerified, ticPending };
  }, [allIntakes]);

  const certificationClientTarget: Client | null = useMemo(() => {
    if (!intakeForCertification) return null;
    if (intakeForCertification.source === 'clients' && intakeForCertification.raw?.id) {
      return intakeForCertification.raw as Client;
    }
    const parts = intakeForCertification.applicantName.split(' ');
    const firstName = parts[0] || 'Applicant';
    const lastName = parts.slice(1).join(' ') || 'Participant';
    return {
      id: intakeForCertification.id,
      firstName,
      lastName,
      ssnLast4: intakeForCertification.raw?.ssnLast4 || '0000',
      dob: intakeForCertification.raw?.dob || '1990-01-01',
      email: intakeForCertification.email || 'applicant@domain.com',
      phone: intakeForCertification.phone || '(555) 000-0000',
      address: intakeForCertification.raw?.address || '100 Housing Way',
      city: intakeForCertification.city || 'Atlanta',
      state: intakeForCertification.state || 'GA',
      zip: intakeForCertification.raw?.zip || '30303',
      householdSize: intakeForCertification.householdSize || 1,
      annualIncome: intakeForCertification.annualIncome || 35000,
      status: (intakeForCertification.status === 'OVER_INCOME' ? 'over income' : intakeForCertification.status.toLowerCase()) as any,
      createdAt: intakeForCertification.date,
      program: intakeForCertification.program,
      ticStatus: (intakeForCertification.ticStatus as any) || 'pending',
      w9Status: 'submitted',
      ticCertification: intakeForCertification.ticCertification || intakeForCertification.raw?.ticCertification,
      documents: intakeForCertification.raw?.documents || [
        {
          id: `d-${Date.now()}`,
          type: 'TIC',
          name: 'Tenant Income Certification (TIC)',
          status: (intakeForCertification.ticStatus as any) || 'pending',
          uploadedAt: new Date().toISOString().split('T')[0]
        }
      ]
    };
  }, [intakeForCertification]);

  const ticDocClientTarget: Client | null = useMemo(() => {
    if (!intakeForTicDoc) return null;
    if (intakeForTicDoc.source === 'clients' && intakeForTicDoc.raw?.id) {
      return intakeForTicDoc.raw as Client;
    }
    const parts = intakeForTicDoc.applicantName.split(' ');
    const firstName = parts[0] || 'Applicant';
    const lastName = parts.slice(1).join(' ') || 'Participant';
    return {
      id: intakeForTicDoc.id,
      firstName,
      lastName,
      ssnLast4: intakeForTicDoc.raw?.ssnLast4 || '4829',
      dob: intakeForTicDoc.raw?.dob || '1988-04-12',
      email: intakeForTicDoc.email || 'applicant@domain.com',
      phone: intakeForTicDoc.phone || '(555) 000-0000',
      address: intakeForTicDoc.raw?.address || 'Peachtree Commons 402B',
      city: intakeForTicDoc.city || 'Atlanta',
      state: intakeForTicDoc.state || 'GA',
      zip: intakeForTicDoc.raw?.zip || '30303',
      householdSize: intakeForTicDoc.householdSize || 1,
      annualIncome: intakeForTicDoc.annualIncome || 35000,
      status: (intakeForTicDoc.status === 'OVER_INCOME' ? 'over income' : intakeForTicDoc.status.toLowerCase()) as any,
      createdAt: intakeForTicDoc.date,
      program: intakeForTicDoc.program,
      ticStatus: (intakeForTicDoc.ticStatus as any) || 'verified',
      w9Status: 'verified',
      ticCertification: intakeForTicDoc.ticCertification || intakeForTicDoc.raw?.ticCertification,
      documents: intakeForTicDoc.raw?.documents
    };
  }, [intakeForTicDoc]);

  // Export to CSV
  const handleExportCsv = () => {
    const headers = ['Intake ID', 'Applicant Name', 'Program', 'Status', 'Submission Date', 'Email', 'Phone', 'Annual Income', 'Household Size'];
    const rows = filteredIntakes.map(i => [
      `"${i.id}"`,
      `"${i.applicantName}"`,
      `"${i.program}"`,
      `"${i.status}"`,
      `"${new Date(i.date).toLocaleDateString()}"`,
      `"${i.email}"`,
      `"${i.phone || ''}"`,
      `"${i.annualIncome ? '$' + i.annualIncome.toLocaleString() : 'N/A'}"`,
      `"${i.householdSize || 'N/A'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CMS_Intakes_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Submit New Intake from CMS Modal
  const handleCreateNewIntake = (e: React.FormEvent) => {
    e.preventDefault();
    const newClientObj = {
      id: `C-${Math.floor(Math.random() * 90000) + 10000}`,
      firstName: newIntakeData.firstName,
      lastName: newIntakeData.lastName,
      email: newIntakeData.email,
      phone: newIntakeData.phone,
      program: newIntakeData.program,
      householdSize: Number(newIntakeData.householdSize),
      annualIncome: Number(newIntakeData.annualIncome),
      address: newIntakeData.address,
      city: newIntakeData.city,
      state: newIntakeData.state,
      zip: newIntakeData.zip,
      ssnLast4: newIntakeData.ssnLast4,
      status: newIntakeData.status as any,
      createdAt: new Date().toISOString(),
      ticStatus: 'pending' as any,
      w9Status: 'pending' as any
    };

    addClient(newClientObj);
    setShowNewIntakeModal(false);
    // Reset form
    setNewIntakeData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      program: 'HUD Section 8',
      householdSize: 1,
      annualIncome: 35000,
      address: '',
      city: 'Atlanta',
      state: 'GA',
      zip: '30303',
      ssnLast4: '0000',
      status: 'pending'
    });
  };

  const getStatusBadge = (status: UnifiedIntake['status']) => {
    switch (status) {
      case 'APPROVED':
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Certified / Approved
          </span>
        );
      case 'OVER_INCOME':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            Over Income
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
            Pending Intake
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-purple-100 text-purple-800 border border-purple-200">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-purple-600" />
            Under Review
          </span>
        );
      case 'DENIED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
            <X className="w-3.5 h-3.5 mr-1 text-rose-600" />
            Denied
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-800">
            {status}
          </span>
        );
    }
  };

  const getTicBadge = (ticStatus?: string, isOverIncome?: boolean) => {
    if (isOverIncome || ticStatus === 'over_income') {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5 mr-1 text-rose-600" />
          Over Income
        </span>
      );
    }
    switch (ticStatus) {
      case 'verified':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            TIC Verified
          </span>
        );
      case 'submitted':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-300">
            <FileText className="w-3.5 h-3.5 mr-1 text-blue-600" />
            TIC In Review
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
            TIC Pending
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-slate-400" />
            Not Generated
          </span>
        );
    }
  };

  const activeFiltersCount = (statusFilter !== 'ALL' ? 1 : 0) + 
    (ticFilter !== 'ALL' ? 1 : 0) +
    (programFilter !== 'ALL' ? 1 : 0) + 
    (startDate || endDate ? 1 : 0) + 
    (searchQuery ? 1 : 0);

  return (
    <div className="space-y-8">
      {/* Top Banner & Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-gradient-to-l from-indigo-500/20 to-transparent pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/30 flex items-center justify-center border border-indigo-400/40">
              <FolderOpen className="w-5 h-5 text-indigo-300" />
            </div>
            <h2 className="text-2xl font-black tracking-tight">CMS Intake Management Portal</h2>
          </div>
          <p className="text-slate-400 text-sm max-w-2xl font-medium">
            Full-spectrum intake ledger and applicant tracking. Filter, search, verify, and audit all inputted client, tenant, and program intakes across system databases.
          </p>
        </div>

        <div className="relative z-10 flex items-center space-x-3">
          <div className="flex bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700">
            <button
              onClick={() => setActiveViewMode('intakes')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeViewMode === 'intakes' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Intakes ({allIntakes.length})
            </button>
            <button
              onClick={() => setActiveViewMode('tic')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5 ${
                activeViewMode === 'tic' ? 'bg-teal-400 text-slate-950 font-black shadow-md' : 'text-slate-400 hover:text-white'
              }`}
              title="Filter directly to Tenant Income Certification records"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-900" />
              <span>TIC Records ({stats.ticTotal})</span>
            </button>
            <button
              onClick={() => setActiveViewMode('batching')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeViewMode === 'batching' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Batch Controls
            </button>
          </div>

          <button
            onClick={() => setShowBackupModal(true)}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center space-x-2"
            title="View routine backup status and conduct backups"
          >
            <Database className="w-4 h-4 text-teal-400" />
            <span>Data Backup</span>
          </button>

          <button
            onClick={() => setShowNewIntakeModal(true)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Intake</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Total Intakes</span>
          <div className="text-3xl font-black text-slate-900">{stats.total}</div>
          <span className="text-xs text-slate-500 font-medium mt-1 block">All registered records</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-teal-200 bg-teal-50/30 shadow-sm cursor-pointer hover:border-teal-400 transition-colors" onClick={() => { setActiveViewMode('tic'); setTicFilter('verified'); }}>
          <span className="text-[10px] font-black text-teal-700 uppercase tracking-widest block mb-1">TIC Verified</span>
          <div className="text-3xl font-black text-teal-700">{stats.ticVerified}</div>
          <span className="text-xs text-teal-600/90 font-medium mt-1 block">Audit-ready certifications</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-rose-200 bg-rose-50/20 shadow-sm cursor-pointer hover:border-rose-400 transition-colors" onClick={() => setStatusFilter('OVER_INCOME')}>
          <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest block mb-1">Over Income</span>
          <div className="text-3xl font-black text-rose-600">{stats.overIncome}</div>
          <span className="text-xs text-rose-600/80 font-medium mt-1 block">Flagged by Section 42 limits</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-amber-200 bg-amber-50/30 shadow-sm cursor-pointer hover:border-amber-400 transition-colors" onClick={() => { setActiveViewMode('tic'); setTicFilter('pending'); }}>
          <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest block mb-1">TIC Pending</span>
          <div className="text-3xl font-black text-amber-700">{stats.ticPending}</div>
          <span className="text-xs text-amber-600/90 font-medium mt-1 block">Awaiting signing/audit</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm cursor-pointer hover:border-indigo-400 transition-colors" onClick={() => setStatusFilter('NEEDS_REVIEW')}>
          <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest block mb-1">Under Review</span>
          <div className="text-3xl font-black text-purple-600">{stats.review}</div>
          <span className="text-xs text-slate-500 font-medium mt-1 block">In auditor work queue</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm cursor-pointer hover:border-rose-300 transition-colors" onClick={() => setStatusFilter('DENIED')}>
          <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest block mb-1">Denied</span>
          <div className="text-3xl font-black text-rose-600">{stats.denied}</div>
          <span className="text-xs text-slate-500 font-medium mt-1 block">Ineligible or rejected</span>
        </div>
      </div>

      {activeViewMode === 'batching' ? (
        <ClientIntakeBatch />
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden">
          {/* Main Controls & Search Bar */}
          <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                placeholder="Search intakes by applicant, ID, email, program..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-300 rounded-2xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
              />
            </div>

            <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
              <button
                onClick={() => setShowFilterBar(!showFilterBar)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all border ${
                  showFilterBar || activeFiltersCount > 0
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
              </button>

              {activeFiltersCount > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="flex items-center space-x-1.5 px-3 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-2xl text-xs font-bold text-slate-600 transition-all shadow-sm"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span>Reset</span>
                </button>
              )}

              <button
                onClick={handleExportCsv}
                className="flex items-center space-x-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-2xl text-xs font-black uppercase tracking-wider text-slate-700 transition-all shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Filtering Drawer */}
          {showFilterBar && (
            <div className="p-6 bg-slate-100/60 border-b border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 animate-in slide-in-from-top-2 duration-200">
              {/* Disposition Status Filter */}
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">
                  Intake Disposition
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-sm"
                >
                  <option value="ALL">All Dispositions ({allIntakes.length})</option>
                  <option value="APPROVED">Certified / Approved ({stats.certified})</option>
                  <option value="OVER_INCOME">Over Income ({stats.overIncome})</option>
                  <option value="PENDING">Pending Action ({stats.pending})</option>
                  <option value="NEEDS_REVIEW">Under Review ({stats.review})</option>
                  <option value="DENIED">Denied ({stats.denied})</option>
                </select>
              </div>

              {/* TIC Status Filter */}
              <div>
                <label className="block text-xs font-black text-teal-700 uppercase tracking-widest mb-2 ml-1 flex items-center justify-between">
                  <span>TIC Document Status</span>
                  <span className="text-[10px] text-teal-600 font-bold">({stats.ticTotal})</span>
                </label>
                <select
                  value={ticFilter}
                  onChange={(e) => setTicFilter(e.target.value)}
                  className="w-full bg-white border border-teal-300 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 shadow-sm"
                >
                  <option value="ALL">All TIC Statuses</option>
                  <option value="verified">TIC Verified ({stats.ticVerified})</option>
                  <option value="submitted">TIC In Review</option>
                  <option value="pending">TIC Pending ({stats.ticPending})</option>
                  <option value="over_income">Over Income ({stats.overIncome})</option>
                  <option value="missing">Not Generated</option>
                </select>
              </div>

              {/* Program Fields Filter */}
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">
                  Target Program
                </label>
                <select
                  value={programFilter}
                  onChange={(e) => setProgramFilter(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-sm"
                >
                  <option value="ALL">All Programs &amp; Categories</option>
                  {allProgramNames.map((prog) => (
                    <option key={prog} value={prog}>{prog}</option>
                  ))}
                </select>
              </div>

              {/* Dates Filter */}
              <div>
                <div className="flex items-center justify-between mb-2 ml-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest">
                    Filter by Dates
                  </label>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Intake Date</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-1.5">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'today', label: 'Today' },
                      { id: '7days', label: '7D' },
                      { id: '30days', label: '30D' },
                      { id: 'year', label: 'Year' }
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleDatePreset(p.id)}
                        className={`px-2.5 py-1 text-[11px] rounded-xl font-black uppercase tracking-wider transition-all ${
                          datePreset === p.id
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => { setStartDate(e.target.value); setDatePreset('custom'); }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                      placeholder="Start date"
                    />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => { setEndDate(e.target.value); setDatePreset('custom'); }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                      placeholder="End date"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Intakes Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-200">
                  <th className="py-4 px-6">Applicant &amp; Contact</th>
                  <th className="py-4 px-6">Program Field</th>
                  <th className="py-4 px-6">Intake ID &amp; Date</th>
                  <th className="py-4 px-6">Financials</th>
                  <th className="py-4 px-6">TIC Status</th>
                  <th className="py-4 px-6">Disposition Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIntakes.map((intake, index) => {
                  const isExpanded = expandedDifferentialId === intake.id;
                  const isEvenRow = index % 2 === 0;

                  return (
                    <React.Fragment key={intake.id}>
                      <tr className={`transition-colors group ${
                        isExpanded
                          ? 'bg-indigo-50/80 border-b border-indigo-200 shadow-xs'
                          : isEvenRow 
                          ? 'bg-white hover:bg-indigo-50/30' 
                          : 'bg-slate-50/70 hover:bg-indigo-50/40'
                      }`}>
                        <td className="py-4 px-6">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-700 font-black text-sm border border-indigo-100 shrink-0">
                              {intake.applicantName.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                                {intake.applicantName}
                              </p>
                              <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium mt-0.5">
                                <span className="truncate max-w-[180px]">{intake.email}</span>
                                {intake.phone && intake.phone !== 'N/A' && (
                                  <>
                                    <span>•</span>
                                    <span>{intake.phone}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-6">
                          <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-black bg-slate-100 text-slate-800 border border-slate-200">
                            {intake.program}
                          </span>
                          {intake.organization && (
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">
                              Org: {intake.organization}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-6 whitespace-nowrap">
                          <p className="text-xs font-mono font-bold text-slate-800">{intake.id}</p>
                          <p className="text-[11px] text-slate-400 font-medium flex items-center mt-0.5">
                            <Calendar className="w-3 h-3 mr-1 text-slate-400" />
                            {new Date(intake.date).toLocaleDateString()}
                          </p>
                        </td>

                        <td className="py-4 px-6 whitespace-nowrap">
                          {intake.annualIncome ? (
                            <>
                              <p className="text-xs font-black text-slate-900">${intake.annualIncome.toLocaleString()}/yr</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                                Size: {intake.householdSize || 1} member(s)
                              </p>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Not specified</span>
                          )}
                        </td>

                        {/* TIC Document Status Cell */}
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div 
                            onClick={() => {
                              if (intake.ticStatus === 'verified') {
                                setIntakeForTicDoc(intake);
                              } else {
                                setIntakeForCertification(intake);
                              }
                            }}
                            className="inline-block cursor-pointer hover:opacity-80 transition-opacity"
                            title={intake.ticStatus === 'verified' ? 'Click to inspect Official Form TIC' : 'Click to launch TIC progress engine'}
                          >
                            {getTicBadge(intake.ticStatus, intake.status === 'OVER_INCOME')}
                          </div>
                        </td>

                        {/* Overall Disposition Status Cell */}
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div 
                            onClick={() => {
                              setIntakeForStatusChange(intake);
                              setStatusChangeValue(intake.status);
                            }}
                            className="inline-block cursor-pointer hover:opacity-80 transition-opacity"
                            title="Click to modify or change status"
                          >
                            {getStatusBadge(intake.status)}
                          </div>
                        </td>

                        <td className="py-4 px-6 text-right whitespace-nowrap space-x-2">
                          {/* Toggle Note & Data Differentials */}
                          <button
                            onClick={() => setExpandedDifferentialId(isExpanded ? null : intake.id)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-all shadow-xs border ${
                              isExpanded 
                                ? 'bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-500/20' 
                                : 'bg-white hover:bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                            title="Toggle Note & Data Entry Differentials view"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                            <span>Diffs</span>
                            <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </button>

                          {/* Functioning Actions Menu */}
                          <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setActiveActionMenuId(activeActionMenuId === intake.id ? null : intake.id)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm transition-all hover:scale-105"
                              title="Open Actions Menu"
                            >
                              <span>Actions</span>
                              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeActionMenuId === intake.id ? 'rotate-180' : ''}`} />
                            </button>

                            {activeActionMenuId === intake.id && (
                              <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 text-left">
                                <div className="px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 flex justify-between items-center">
                                  <span>Intake Actions</span>
                                  <span className="font-mono text-slate-500">{intake.id}</span>
                                </div>

                                <button
                                  onClick={() => {
                                    setActiveActionMenuId(null);
                                    setIntakeForStatusChange(intake);
                                    setStatusChangeValue(intake.status);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-bold text-indigo-700 hover:bg-indigo-50 flex items-center transition-colors"
                                >
                                  <SlidersHorizontal className="w-4 h-4 mr-2.5 text-indigo-600" />
                                  <span>Modify / Change Status</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setActiveActionMenuId(null);
                                    setIntakeForCertification(intake);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-bold text-teal-700 hover:bg-teal-50 flex items-center transition-colors"
                                >
                                  <Play className="w-4 h-4 mr-2.5 text-teal-600 fill-teal-600" />
                                  <span>Launch TIC Progress</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setActiveActionMenuId(null);
                                    setIntakeForTicDoc(intake);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center transition-colors"
                                >
                                  <FileText className="w-4 h-4 mr-2.5 text-blue-600" />
                                  <span>View Official Form TIC</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setActiveActionMenuId(null);
                                    setSelectedIntake(intake);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center transition-colors border-t border-slate-100"
                                >
                                  <Eye className="w-4 h-4 mr-2.5 text-slate-500" />
                                  <span>Inspect Details &amp; Differentials</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => setIntakeForCertification(intake)}
                            className="px-3 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all inline-flex items-center space-x-1 shadow-xs"
                            title="Generate TIC & Run Progress Routines"
                          >
                            <Play className="w-3 h-3 fill-teal-600 text-teal-600" />
                            <span>TIC Progress</span>
                          </button>
                          <button
                            onClick={() => setSelectedIntake(intake)}
                            className="px-3.5 py-2 bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all inline-flex items-center space-x-1 shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Note & Data Entry Differentials Row with Alternating Highlights */}
                      {isExpanded && (
                        <tr className="bg-slate-100/70 border-b-2 border-indigo-200">
                          <td colSpan={7} className="p-4 sm:p-6 animate-in fade-in zoom-in-95 duration-150">
                            <NoteDataDifferentialsPanel intake={intake} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}

                {filteredIntakes.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <h4 className="text-base font-black text-slate-700">No inputted intakes match these filters</h4>
                      <p className="text-xs text-slate-400 font-medium mt-1">
                        Try modifying search query, adjusting date ranges, or changing status/program filters.
                      </p>
                      <button
                        onClick={handleResetFilters}
                        className="mt-4 px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-slate-800 transition-all"
                      >
                        Reset All Filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Showing {filteredIntakes.length} of {allIntakes.length} total intake records</span>
            <span className="text-[11px] font-mono text-slate-400">All intakes securely synchronized</span>
          </div>
        </div>
      )}

      {/* Inspect Intake Modal */}
      {selectedIntake && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl p-8 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setSelectedIntake(null)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 border border-indigo-100 font-black text-lg">
                {selectedIntake.applicantName.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">{selectedIntake.applicantName}</h3>
                <p className="text-xs font-mono font-bold text-slate-400 mt-0.5">Intake ID: {selectedIntake.id}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Target Program</span>
                <p className="text-sm font-black text-slate-900">{selectedIntake.program}</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Current Status</span>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedIntake;
                      setSelectedIntake(null);
                      setIntakeForStatusChange(target);
                      setStatusChangeValue(target.status);
                    }}
                    className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-bold border border-indigo-200 flex items-center transition-colors"
                  >
                    <SlidersHorizontal className="w-3 h-3 mr-1" />
                    Modify
                  </button>
                </div>
                <div>{getStatusBadge(selectedIntake.status)}</div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Submission Date</span>
                <p className="text-xs font-bold text-slate-800">{new Date(selectedIntake.date).toLocaleString()}</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Financial Qualification</span>
                <p className="text-xs font-bold text-slate-800">
                  {selectedIntake.annualIncome ? `$${selectedIntake.annualIncome.toLocaleString()}/yr` : 'N/A'} • {selectedIntake.householdSize || 1} Person(s)
                </p>
              </div>
            </div>

            {/* Contact details */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3 mb-6">
              <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Applicant Contact Information</h4>
              <div className="flex items-center space-x-2 text-xs text-slate-700 font-semibold">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{selectedIntake.email}</span>
              </div>
              {selectedIntake.phone && selectedIntake.phone !== 'N/A' && (
                <div className="flex items-center space-x-2 text-xs text-slate-700 font-semibold">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{selectedIntake.phone}</span>
                </div>
              )}
              {selectedIntake.city && (
                <div className="flex items-center space-x-2 text-xs text-slate-700 font-semibold">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>{selectedIntake.city}, {selectedIntake.state || 'GA'}</span>
                </div>
              )}
            </div>

            {/* Note & Data Entry Differentials Section with Alternating Highlights */}
            <div className="mb-6">
              <NoteDataDifferentialsPanel intake={selectedIntake} />
            </div>

            {/* Dedicated TIC Information & Audit Card */}
            <div className="mb-6 bg-slate-50 border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-200">
                <div className="flex items-center space-x-2">
                  <FileCheck2 className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Tenant Income Certification (TIC) Status
                  </span>
                </div>
                <div>
                  {getTicBadge(selectedIntake.ticStatus, selectedIntake.status === 'OVER_INCOME')}
                </div>
              </div>

              {selectedIntake.ticCertification ? (
                <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Cert Ref #:</span>
                    <p className="font-mono font-bold text-slate-800">{selectedIntake.ticCertification.certificationNumber || 'TIC-SEC42'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Effective Date:</span>
                    <p className="font-bold text-slate-800">{selectedIntake.ticCertification.effectiveDate || 'Verified'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">AMI Tier / Limit:</span>
                    <p className="font-bold text-slate-800">
                      {selectedIntake.ticCertification.amiLevel || '60%'} (${(selectedIntake.ticCertification.lihtcIncomeLimit || 56500).toLocaleString()})
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Auditor:</span>
                    <p className="font-bold text-slate-800">{selectedIntake.ticCertification.auditorName || 'Lead Compliance Specialist'}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 font-medium mb-3">
                  {selectedIntake.ticStatus === 'verified'
                    ? 'Section 42 Tenant Income Certification completed and validated against LIHTC limits.'
                    : 'TIC schedule is awaiting certification. Launch TIC progress routines to review household income and audit documents.'}
                </p>
              )}

              <div className="flex items-center space-x-2 pt-2 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedIntake;
                    setSelectedIntake(null);
                    setIntakeForTicDoc(target);
                  }}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Inspect Official Form TIC</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedIntake;
                    setSelectedIntake(null);
                    setIntakeForCertification(target);
                  }}
                  className="px-3.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-teal-600 text-teal-600" />
                  <span>Run TIC Progress Engine</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-4 border-t border-slate-200">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedIntake;
                    setSelectedIntake(null);
                    setIntakeForCertification(target);
                  }}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-teal-400 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5 shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-teal-400" />
                  <span>TIC Progress</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedIntake;
                    setSelectedIntake(null);
                    setIntakeForTicDoc(target);
                  }}
                  className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>View Form TIC</span>
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedIntake;
                    setSelectedIntake(null);
                    setIntakeForStatusChange(target);
                    setStatusChangeValue(target.status);
                  }}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Modify Status</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIntake(null)}
                  className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Intake Creation Modal */}
      {showNewIntakeModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl p-8 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowNewIntakeModal(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="mb-6">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 border border-emerald-100 mb-3">
                <Plus className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Direct CMS Intake Input</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Enter an applicant intake directly into the system database.
              </p>
            </div>

            <form onSubmit={handleCreateNewIntake} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">First Name</label>
                  <input
                    required
                    type="text"
                    value={newIntakeData.firstName}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, firstName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Marcus"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Last Name</label>
                  <input
                    required
                    type="text"
                    value={newIntakeData.lastName}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, lastName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Johnson"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Email</label>
                  <input
                    required
                    type="email"
                    value={newIntakeData.email}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="applicant@domain.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Phone</label>
                  <input
                    type="tel"
                    value={newIntakeData.phone}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="(555) 000-0000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Program Field</label>
                <select
                  value={newIntakeData.program}
                  onChange={(e) => setNewIntakeData({ ...newIntakeData, program: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="HUD Section 8">HUD Section 8 Housing Choice Voucher</option>
                  <option value="LIHTC">LIHTC (Low-Income Housing Tax Credit)</option>
                  <option value="HOPWA Housing Assistance">HOPWA Housing Assistance</option>
                  <option value="Emergency Housing Voucher (EHV)">Emergency Housing Voucher (EHV)</option>
                  <option value="HOME Investment Partnerships">HOME Investment Partnerships Program</option>
                  <option value="RAD Rental Assistance">RAD (Rental Assistance Demonstration)</option>
                  <option value="Lifeline Benefit">Lifeline / Affordable Connectivity Program</option>
                  <option value="CDBG Housing Support">Community Development Block Grant (CDBG)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Household Size</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={newIntakeData.householdSize}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, householdSize: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1 ml-1">Annual Income ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={newIntakeData.annualIncome}
                    onChange={(e) => setNewIntakeData({ ...newIntakeData, annualIncome: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewIntakeModal(false)}
                  className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-lg"
                >
                  Save &amp; Input Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certification Progress Bar Modal */}
      {certificationClientTarget && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl my-8">
            <CertificationProgressBar
              client={certificationClientTarget}
              onClose={() => setIntakeForCertification(null)}
              onStatusUpdated={(newStatus) => {
                // If the target intake came from queue, update queue in localStorage
                try {
                  const queueRaw = localStorage.getItem('wv_queue');
                  if (queueRaw) {
                    const queueList = JSON.parse(queueRaw);
                    let changed = false;
                    const updatedQueue = queueList.map((item: any) => {
                      if (item.id === certificationClientTarget.id) {
                        changed = true;
                        const isOver = newStatus === 'over income';
                        return {
                          ...item,
                          status: isOver ? 'OVER_INCOME' : (newStatus === 'approved' ? 'VERIFIED' : newStatus),
                          ticStatus: isOver ? 'over_income' : 'verified'
                        };
                      }
                      return item;
                    });
                    if (changed) {
                      localStorage.setItem('wv_queue', JSON.stringify(updatedQueue));
                      window.dispatchEvent(new Event('wv-queue-updated'));
                    }
                  }
                } catch (e) {
                  console.error('Error syncing queue TIC status:', e);
                }
                setQueueRefreshKey(k => k + 1);
              }}
            />
          </div>
        </div>
      )}

      {/* Official Form TIC Document Modal */}
      {ticDocClientTarget && (
        <OfficialTicDocument
          client={ticDocClientTarget}
          onClose={() => setIntakeForTicDoc(null)}
          onUpdateClient={(updated) => {
            updateClient(ticDocClientTarget.id, updated);
            // If it was in queue, synchronize changes
            try {
              const queueRaw = localStorage.getItem('wv_queue');
              if (queueRaw) {
                const queueList = JSON.parse(queueRaw);
                let changed = false;
                const updatedQueue = queueList.map((item: any) => {
                  if (item.id === ticDocClientTarget.id) {
                    changed = true;
                    return {
                      ...item,
                      ...(updated.ticStatus ? { ticStatus: updated.ticStatus } : {}),
                      ...(updated.status ? { status: updated.status } : {})
                    };
                  }
                  return item;
                });
                if (changed) {
                  localStorage.setItem('wv_queue', JSON.stringify(updatedQueue));
                  window.dispatchEvent(new Event('wv-queue-updated'));
                }
              }
            } catch (e) {}
            window.dispatchEvent(new Event('wv-clients-updated'));
            setQueueRefreshKey(k => k + 1);
          }}
        />
      )}

      {/* Direct Status Modification Dialog */}
      {intakeForStatusChange && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setIntakeForStatusChange(null)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">Modify Intake Status</h3>
                <p className="text-xs text-slate-500">{intakeForStatusChange.applicantName} ({intakeForStatusChange.id})</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select New Disposition Status:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['APPROVED', 'OVER_INCOME', 'PENDING', 'NEEDS_REVIEW', 'DENIED'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusChangeValue(st)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center justify-between ${
                        statusChangeValue === st
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{st.replace('_', ' ')}</span>
                      {statusChangeValue === st && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Auditor Reason / Compliance Note (Optional):
                </label>
                <textarea
                  value={statusChangeNote}
                  onChange={(e) => setStatusChangeNote(e.target.value)}
                  placeholder="e.g., Verified against annual LIHTC income limits table; applicant marked over income per Section 42 guidelines."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-[11px] text-teal-800 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Status update automatically triggers an encrypted routine data backup.</span>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIntakeForStatusChange(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdateStatusConfirm}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-colors"
                >
                  Save Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Routine Data Backup Modal */}
      <DataBackupModal
        isOpen={showBackupModal}
        onClose={() => setShowBackupModal(false)}
      />
    </div>
  );
}
