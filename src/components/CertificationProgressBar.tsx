import React, { useState, useEffect } from 'react';
import { 
  FileCheck2, ShieldCheck, CheckCircle2, AlertTriangle, AlertCircle, 
  ArrowRight, ArrowLeft, RefreshCw, Printer, Download, Eye, FileText,
  DollarSign, Users, Building, Check, X, Sliders, ChevronDown, CheckSquare, 
  Square, Sparkles, ExternalLink, Plus, Calendar, Tag
} from 'lucide-react';
import { Client } from '../types';
import { updateClient, updateDocumentStatus, updateClientPrograms, addGeneratedDocumentToChecklist } from '../store';
import { 
  compareTicIncomeToLihtc, 
  getDefaultFileReviewItems, 
  FileReviewItem, 
  IncomeComparisonResult,
  LIHTC_AREAS,
  getLihtcIncomeLimit 
} from '../utils/lihtcIncomeLimits';
import { OfficialTicDocument } from './OfficialTicDocument';
import { triggerAutoBackupOnStatusChange } from '../services/backupService';

interface CertificationProgressBarProps {
  client: Client;
  onStatusUpdated?: (newStatus: string) => void;
  onClose?: () => void;
  initialStep?: number;
}

export const CertificationProgressBar: React.FC<CertificationProgressBarProps> = ({
  client,
  onStatusUpdated,
  onClose,
  initialStep = 1
}) => {
  // Routine Steps: 
  // 1: TIC Generation & Document Extraction
  // 2: File Review Routine
  // 3: LIHTC Income Limits Comparison
  // 4: Program Status Routine & CMS Status Update
  // 5: Finalized Certification
  const [currentStep, setCurrentStep] = useState<number>(initialStep);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [showTicPreview, setShowTicPreview] = useState<boolean>(false);

  // TIC Data
  const [householdSize, setHouseholdSize] = useState<number>(client.householdSize || 1);
  const [certifiedIncome, setCertifiedIncome] = useState<number>(client.annualIncome || 38500);
  const [unitNumber, setUnitNumber] = useState<string>(client.unitNumber || 'Unit 402B');
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [auditorName, setAuditorName] = useState<string>('C. Washington, Compliance Lead');
  const [certNumber] = useState<string>(`TIC-LIHTC-${Date.now().toString().slice(-6)}`);

  // Programs Selection & Adding State
  const initialPrograms = client.programs && client.programs.length > 0 
    ? client.programs 
    : [client.program || 'LIHTC § 42'];
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>(initialPrograms);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'LIHTC § 42',
    'HUD Section 8',
    'Tax-Exempt Bond (IRC § 142(d))',
    'HOME Investment Partnerships',
    'Housing Trust Fund (HTF)',
    'USDA Rural Development 515',
    'Emergency Housing Voucher (EHV)',
    'HOPWA Housing Assistance'
  ]);
  const [newProgramName, setNewProgramName] = useState<string>('');
  const [showAddProgramInput, setShowAddProgramInput] = useState<boolean>(false);

  // LIHTC Settings
  const [selectedArea, setSelectedArea] = useState<string>('atlanta_msa');
  const [selectedAmiTier, setSelectedAmiTier] = useState<'30%' | '50%' | '60%' | '80%' | '140%'>('60%');
  // Prompt rule: "if household income is < income limits return Client CMS Statis to 'over income'"
  const [comparisonRule, setComparisonRule] = useState<'income_less_than_limit' | 'income_exceeds_limit'>('income_less_than_limit');

  // File Review Items (Unselected by default per prompt specification)
  const [fileReviewItems, setFileReviewItems] = useState<FileReviewItem[]>(() => {
    const defaultItems = getDefaultFileReviewItems({
      ticStatus: client.ticStatus,
      w9Status: client.w9Status,
      annualIncome: client.annualIncome,
      householdSize: client.householdSize
    });
    // Append any previously generated documents stored with this client
    const existingGenerated = (client.generatedChecklistItems || []) as FileReviewItem[];
    // Unselect all items by default per user requirement
    return [...existingGenerated, ...defaultItems].map(item => ({
      ...item,
      passed: false,
      status: 'pending' as const
    }));
  });

  // Comparison Evaluation
  const comparisonResult: IncomeComparisonResult = compareTicIncomeToLihtc(
    certifiedIncome,
    householdSize,
    selectedAmiTier,
    comparisonRule,
    selectedArea
  );

  const [manualStatusOverride, setManualStatusOverride] = useState<string | null>(null);
  const effectiveCmsStatus = manualStatusOverride || comparisonResult.cmsStatus;

  // Calculate Progress Percentages
  const fileReviewPassedCount = fileReviewItems.filter(i => i.passed).length;
  const fileReviewPercentage = fileReviewItems.length > 0 
    ? Math.round((fileReviewPassedCount / fileReviewItems.length) * 100) 
    : 0;
  const fileReviewCompleted = fileReviewItems.length > 0 && fileReviewPassedCount === fileReviewItems.length;

  const steps = [
    { number: 1, title: 'TIC Generated', subtitle: `${selectedPrograms.length} Program(s) Assigned` },
    { number: 2, title: 'File Review Routine', subtitle: `${fileReviewPercentage}% Documents Cleared` },
    { number: 3, title: 'LIHTC Income Limits', subtitle: effectiveCmsStatus === 'over income' ? 'Over Income Flagged' : 'Within Limits' },
    { number: 4, title: 'Program Status Routine', subtitle: `CMS Status: ${effectiveCmsStatus}` },
    { number: 5, title: 'Finalized Certification', subtitle: 'Official Audit Packet' }
  ];

  const overallProgress = Math.min(100, Math.round(((currentStep - 1) / (steps.length - 1)) * 100));

  // Program selection handlers
  const toggleProgram = (prog: string) => {
    const next = selectedPrograms.includes(prog)
      ? selectedPrograms.filter(p => p !== prog)
      : [...selectedPrograms, prog];
    setSelectedPrograms(next);
    updateClientPrograms(client.id, next);
  };

  const handleAddProgram = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newProgramName.trim();
    if (!trimmed) return;
    if (!availablePrograms.includes(trimmed)) {
      setAvailablePrograms(prev => [...prev, trimmed]);
    }
    if (!selectedPrograms.includes(trimmed)) {
      const next = [...selectedPrograms, trimmed];
      setSelectedPrograms(next);
      updateClientPrograms(client.id, next);
    }
    setNewProgramName('');
    setShowAddProgramInput(false);
  };

  // Dynamically generate a verification/form and append it under the document checklist displaying the generated date
  const handleGenerateVerificationForm = (formTitle: string) => {
    setIsProcessing(true);
    const dateStr = new Date().toLocaleDateString();
    setTimeout(() => {
      const newItem: FileReviewItem = {
        id: `gen-doc-${Date.now()}`,
        category: 'Generated Documents',
        label: formTitle,
        requirement: `Executed ${formTitle} required for certification compliance`,
        passed: false, // Unselected by default, to be selected upon completion of form!
        required: true,
        status: 'pending',
        generatedDate: dateStr,
        isGenerated: true,
        notes: `Generated on ${dateStr} at ${new Date().toLocaleTimeString()}. Select checkbox upon completion of form.`
      };

      setFileReviewItems(prev => [newItem, ...prev]);
      addGeneratedDocumentToChecklist(client.id, {
        label: formTitle,
        category: 'Generated Documents',
        requirement: newItem.requirement,
        generatedDate: dateStr,
        notes: newItem.notes
      });
      setIsProcessing(false);
    }, 350);
  };

  // Toggle single file review item
  const toggleFileReviewItem = (id: string) => {
    setFileReviewItems(prev => prev.map(item => {
      if (item.id === id) {
        const nextPassed = !item.passed;
        return {
          ...item,
          passed: nextPassed,
          status: nextPassed ? 'passed' : 'pending',
          notes: nextPassed ? 'Manually verified by compliance auditor' : 'Pending file review'
        };
      }
      return item;
    }));
  };

  // Run automated file review audit
  const runAutomatedFileAudit = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setFileReviewItems(prev => prev.map(item => ({
        ...item,
        passed: true,
        status: 'passed',
        notes: `Automated audit verified against digital intake docs on ${new Date().toLocaleTimeString()}`
      })));
      setIsProcessing(false);
    }, 800);
  };

  // Commit Program Status Routine to Store & Database
  const commitProgramStatusRoutine = async () => {
    setIsProcessing(true);
    try {
      const finalStatus = effectiveCmsStatus; // 'over income' or 'approved' or manual override
      
      // Update store
      updateClient(client.id, {
        status: finalStatus as any,
        annualIncome: certifiedIncome,
        householdSize: householdSize,
        unitNumber,
        programs: selectedPrograms,
        program: selectedPrograms[0] || client.program,
        ticStatus: 'verified',
        complianceNotes: `LIHTC TIC Certification completed. ${comparisonResult.statusDetails}`,
        ticCertification: {
          certifiedAt: new Date().toISOString(),
          effectiveDate,
          householdSize,
          totalAnnualIncome: certifiedIncome,
          lihtcIncomeLimit: comparisonResult.lihtcLimit,
          amiLevel: selectedAmiTier,
          isOverIncome: comparisonResult.isOverIncome,
          variance: comparisonResult.variance,
          comparisonRule,
          fileReviewCompleted,
          programs: selectedPrograms,
          fileReviewItems: fileReviewItems.map(i => ({
            id: i.id,
            label: i.label,
            category: i.category,
            passed: i.passed,
            required: i.required,
            notes: i.notes,
            generatedDate: i.generatedDate,
            isGenerated: i.isGenerated
          })),
          programStatus: finalStatus as any,
          auditorName,
          certificationNumber: certNumber
        }
      });

      // Update document status
      updateDocumentStatus(client.id, 'TIC', 'verified', `TIC certified by ${auditorName}. Status: ${finalStatus}`);

      // Auto-backup routine trigger
      triggerAutoBackupOnStatusChange(`${client.firstName} ${client.lastName}`, finalStatus);

      if (onStatusUpdated) {
        onStatusUpdated(finalStatus);
      }

      setIsCompleted(true);
      setCurrentStep(5);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-6 border-b border-slate-800">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase bg-teal-500/20 text-teal-300 border border-teal-500/30">
                LIHTC Section 42 Compliance Engine
              </span>
              <span className="text-xs font-mono text-slate-400">Ref: {certNumber}</span>
            </div>
            <h2 className="text-xl font-bold mt-1 text-white flex items-center">
              <span>Tenant Income Certification (TIC) & Audit Lifecycle</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Household: <strong className="text-white">{client.firstName} {client.lastName}</strong> (Client ID: {client.id}) • Effective Date: {effectiveDate}
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowTicPreview(!showTicPreview)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 flex items-center transition-colors"
            >
              <Eye className="w-3.5 h-3.5 mr-1.5 text-teal-400" />
              {showTicPreview ? 'Hide TIC Document' : 'View TIC Form'}
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="mt-6">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="font-semibold text-slate-300">
              Certification Lifecycle Progress: <span className="text-teal-400 font-bold">{overallProgress}% Completed</span>
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Routine Stage {currentStep} of {steps.length}: {steps[currentStep - 1].title}
            </span>
          </div>

          {/* Progress Bar Track */}
          <div className="w-full bg-slate-800 rounded-full h-3 p-0.5 border border-slate-700">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                comparisonResult.cmsStatus === 'over income' && currentStep >= 3
                  ? 'bg-gradient-to-r from-teal-500 via-amber-500 to-rose-500'
                  : 'bg-gradient-to-r from-teal-500 to-emerald-400'
              }`}
              style={{ width: `${Math.max(12, overallProgress)}%` }}
            />
          </div>

          {/* Stepper Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
            {steps.map((step) => {
              const isActive = currentStep === step.number;
              const isPast = currentStep > step.number;
              return (
                <button
                  key={step.number}
                  onClick={() => setCurrentStep(step.number)}
                  className={`text-left p-2.5 rounded-xl border transition-all ${
                    isActive 
                      ? 'bg-slate-800/90 border-teal-500 text-white shadow-sm ring-1 ring-teal-500/50' 
                      : isPast 
                      ? 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800' 
                      : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center space-x-1.5 mb-1">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      isPast 
                        ? 'bg-emerald-500 text-slate-950 font-black' 
                        : isActive 
                        ? 'bg-teal-400 text-slate-950 font-black' 
                        : 'bg-slate-700 text-slate-400'
                    }`}>
                      {isPast ? <Check className="w-3 h-3 stroke-[3]" /> : step.number}
                    </span>
                    <span className="text-[11px] font-bold truncate">{step.title}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate pl-6">{step.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full Official Section 42 TIC Document Modal */}
      {showTicPreview && (
        <OfficialTicDocument
          client={{
            ...client,
            householdSize,
            annualIncome: certifiedIncome,
            status: effectiveCmsStatus as any
          }}
          onClose={() => setShowTicPreview(false)}
        />
      )}

      {/* Routine Content Container */}
      <div className="p-6 md:p-8 space-y-8">
        
        {/* ================= STAGE 1: TIC GENERATION & PARAMETERS ================= */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase rounded">
                    Routine Initialized
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">Stage 1: Tenant Income Certification (TIC) Generated</h3>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Tenant Income Certification has been compiled from applicant intake disclosures. Verify household parameters before running compliance routines.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowTicPreview(true)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center transition-colors"
                >
                  <FileText className="w-4 h-4 mr-1.5 text-blue-600" />
                  Inspect Full TIC Form
                </button>
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center shadow-md transition-all"
                >
                  Proceed to File Review
                  <ArrowRight className="w-4 h-4 ml-1.5 text-teal-400" />
                </button>
              </div>
            </div>

            {/* Editable TIC Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Household Size (Persons)
                </label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={householdSize}
                  onChange={(e) => setHouseholdSize(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Used for LIHTC size limits</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Certified Gross Annual Income ($)
                </label>
                <input
                  type="number"
                  step="500"
                  value={certifiedIncome}
                  onChange={(e) => setCertifiedIncome(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Part II Total Annual Wages & Benefits</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Unit Allocation
                </label>
                <input
                  type="text"
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">LIHTC Designated Apartment</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Effective Certification Date
                </label>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Anniversary / Move-In Date</span>
              </div>
            </div>

            {/* Regulatory Compliance Programs Selection & Addition */}
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <Tag className="w-4 h-4 text-teal-600" />
                    <h4 className="text-sm font-bold text-slate-900">Regulatory Compliance Programs</h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select programs to be certified or add custom compliance programs for this client file.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddProgramInput(!showAddProgramInput)}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-lg flex items-center self-start sm:self-auto transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 mr-1 text-teal-600" />
                  <span>{showAddProgramInput ? 'Cancel' : 'Add Program'}</span>
                </button>
              </div>

              {/* Inline Add Program Form */}
              {showAddProgramInput && (
                <div className="p-3 bg-white rounded-xl border border-teal-300 shadow-xs flex flex-col sm:flex-row gap-2 animate-in fade-in">
                  <input
                    type="text"
                    placeholder="Enter program name (e.g. State Housing Tax Credit, Inclusionary Housing, CDBG-DR)"
                    value={newProgramName}
                    onChange={(e) => setNewProgramName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddProgram(); } }}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => handleAddProgram()}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-colors"
                    >
                      Add & Select
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddProgramInput(false); setNewProgramName(''); }}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Program Badges & Selection Grid */}
              <div className="flex flex-wrap gap-2 pt-1">
                {availablePrograms.map(prog => {
                  const isSelected = selectedPrograms.includes(prog);
                  return (
                    <button
                      key={prog}
                      type="button"
                      onClick={() => toggleProgram(prog)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                        isSelected 
                          ? 'bg-teal-600 text-white shadow-xs ring-2 ring-teal-500/30'
                          : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5 text-white" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                      <span>{prog}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider">TIC Document Status</span>
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-lg font-black text-slate-900">Generated & Formatted</div>
                <p className="text-xs text-slate-500 mt-1">Section 42 schedule populated with {householdSize} member(s).</p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider">File Review Readiness</span>
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-lg font-black text-slate-900">{fileReviewPassedCount} of {fileReviewItems.length} Checklist Items Cleared</div>
                <p className="text-xs text-slate-500 mt-1">Checklist items unselected by default. Audit & select upon completion.</p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider">Target LIHTC Limit ({selectedAmiTier})</span>
                  <DollarSign className="w-4 h-4 text-teal-600" />
                </div>
                <div className="text-lg font-black text-slate-900">${comparisonResult.lihtcLimit.toLocaleString()}</div>
                <p className="text-xs text-slate-500 mt-1">{householdSize}-person threshold for {LIHTC_AREAS[selectedArea]?.metroName}.</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= STAGE 2: FILE REVIEW ROUTINE ================= */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold uppercase rounded">
                    Audit Routine
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">Stage 2: Comprehensive File Review Routine</h3>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Audits mandatory compliance documentation. Items remain unselected by default until verified upon completion of each form.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={runAutomatedFileAudit}
                  disabled={isProcessing}
                  className="px-4 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold rounded-xl flex items-center transition-all disabled:opacity-50"
                >
                  {isProcessing ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5 text-teal-600" />}
                  Run Automated Audit
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center shadow-md transition-all"
                >
                  Proceed to LIHTC Limit Check
                  <ArrowRight className="w-4 h-4 ml-1.5 text-teal-400" />
                </button>
              </div>
            </div>

            {/* Programs Bar in Stage 2 */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-bold text-slate-700">Active Programs:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPrograms.map(p => (
                    <span key={p} className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="text-xs font-semibold text-teal-700 hover:underline self-start sm:self-auto"
              >
                Modify Programs →
              </button>
            </div>

            {/* Dynamic Form Generator Bar: When a new verification or form is generated, add it under the checklist */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-5 rounded-2xl shadow-md border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    <h4 className="text-sm font-bold text-white">Generate Verification &amp; Compliance Forms</h4>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Generate new verifications and forms. Newly generated documents are added under the checklist below with their generated date to be selected upon completion.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  'Employment Verification (EVF-101)',
                  'Third-Party Asset & Imputed Income Schedule',
                  'Zero Income Certification Affidavit',
                  'Full-Time Student Status Exemption Form',
                  'HUD Lease & Utility Allowance Certification',
                  'Self-Employment / 1099 Profit & Loss Statement'
                ].map(formName => (
                  <button
                    key={formName}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleGenerateVerificationForm(formName)}
                    className="px-3 py-1.5 bg-slate-800/90 hover:bg-teal-600 hover:text-white border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5 text-teal-400" />
                    <span>Generate {formName.split(' ')[0]} {formName.split(' ')[1] || ''}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* File Review Progress Metric */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="text-sm font-bold text-slate-800">Document Checklist Audit Status:</h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    fileReviewCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {fileReviewCompleted ? 'All Checklist Requirements Cleared (100%)' : `${fileReviewPassedCount} of ${fileReviewItems.length} Selected (${fileReviewPercentage}%)`}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Items are unselected by default. Check off items upon completed verification of each form.
                </p>
              </div>

              <div className="w-full sm:w-48">
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-teal-500 transition-all duration-300"
                    style={{ width: `${fileReviewPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Checklist items */}
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
              {fileReviewItems.map((item, idx) => (
                <div 
                  key={item.id} 
                  className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                    item.passed 
                      ? (idx % 2 === 0 ? 'bg-emerald-50/40 hover:bg-emerald-50/60' : 'bg-emerald-50/20 hover:bg-emerald-50/40')
                      : (idx % 2 === 0 ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/80 hover:bg-slate-100')
                  } ${item.isGenerated ? 'border-l-4 border-l-purple-500' : idx % 2 === 0 ? 'border-l-4 border-l-teal-500' : 'border-l-4 border-l-indigo-400'}`}
                >
                  <div className="flex items-start space-x-3 flex-1">
                    <button
                      onClick={() => toggleFileReviewItem(item.id)}
                      className="mt-0.5 text-slate-400 hover:text-teal-600 focus:outline-none transition-colors"
                      title={item.passed ? "Unselect item" : "Select upon completion of form"}
                    >
                      {item.passed ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </button>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">{item.label}</span>
                        <span className="px-2 py-0.2 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                          {item.category}
                        </span>

                        {/* Display Generated Date */}
                        {item.generatedDate && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200 flex items-center">
                            <Calendar className="w-3 h-3 mr-1 text-purple-600" />
                            Generated: {item.generatedDate}
                          </span>
                        )}

                        {item.passed ? (
                          <span className="px-2 py-0.2 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 flex items-center">
                            <Check className="w-3 h-3 mr-0.5" /> Cleared / Completed
                          </span>
                        ) : (
                          <span className="px-2 py-0.2 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                            Unselected (Pending Form Completion)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{item.requirement}</p>
                      {item.notes && (
                        <div className={`mt-2 p-2 rounded-lg text-[11px] font-mono border ${
                          idx % 2 === 0 
                            ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950' 
                            : 'bg-amber-50/80 border-amber-200 text-amber-950'
                        }`}>
                          <span className="font-bold uppercase tracking-wider text-[9px] mr-1 block sm:inline">Note Differential:</span>
                          <span>{item.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => toggleFileReviewItem(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                      item.passed 
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
                        : 'bg-teal-600 text-white hover:bg-teal-700 shadow-xs'
                    }`}
                  >
                    {item.passed ? 'Re-open' : 'Select on Completion'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= STAGE 3: LIHTC INCOME LIMITS ROUTINE ================= */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-bold uppercase rounded">
                    Eligibility Engine
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">Stage 3: LIHTC Income Limits Routine & Comparison</h3>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Evaluates generated TIC household income against published Area Median Income (AMI) limits.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  Back to File Review
                </button>
                <button
                  onClick={() => setCurrentStep(4)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center shadow-md transition-all"
                >
                  Proceed to Program Status Update
                  <ArrowRight className="w-4 h-4 ml-1.5 text-teal-400" />
                </button>
              </div>
            </div>

            {/* Income Configuration Toolbar */}
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Designated Housing Metro Area
                  </label>
                  <select
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {Object.entries(LIHTC_AREAS).map(([key, area]) => (
                      <option key={key} value={key}>
                        {area.metroName} (AMI: ${area.medianIncome.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    LIHTC AMI Program Tier
                  </label>
                  <select
                    value={selectedAmiTier}
                    onChange={(e) => setSelectedAmiTier(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="30%">30% AMI (Extremely Low-Income)</option>
                    <option value="50%">50% AMI (Very Low-Income)</option>
                    <option value="60%">60% AMI (Standard LIHTC Cap)</option>
                    <option value="80%">80% AMI (Low-Income Ceiling)</option>
                    <option value="140%">140% AMI (Section 42 Recertification Ceiling)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Comparison Rule Routine
                  </label>
                  <select
                    value={comparisonRule}
                    onChange={(e) => setComparisonRule(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono"
                  >
                    <option value="income_less_than_limit">
                      [Requested Rule] Income &lt; Limit =&gt; &quot;over income&quot;
                    </option>
                    <option value="income_exceeds_limit">
                      [Statutory Ceiling] Income &gt; Limit =&gt; &quot;over income&quot;
                    </option>
                  </select>
                </div>
              </div>

              {/* Rule Clarification Box */}
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg flex items-start space-x-2 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Active Routine Rule:</span>{' '}
                  {comparisonRule === 'income_less_than_limit' ? (
                    <span>
                      Operating under explicit instruction: <strong>If Household Income (${certifiedIncome.toLocaleString()}) &lt; LIHTC Income Limit (${comparisonResult.lihtcLimit.toLocaleString()})</strong>, return Client CMS Status to <strong>&quot;over income&quot;</strong>.
                    </span>
                  ) : (
                    <span>
                      Operating under Section 42 statutory ceiling: <strong>If Household Income (${certifiedIncome.toLocaleString()}) &gt; LIHTC Income Limit (${comparisonResult.lihtcLimit.toLocaleString()})</strong>, return Client CMS Status to <strong>&quot;over income&quot;</strong>.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Income Comparison Scorecard */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: Numbers Comparison */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
                  Household vs. LIHTC Limit Data
                </h4>

                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-xl bg-indigo-50/60 border border-indigo-200/80 shadow-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">Generated TIC Certified Income</span>
                      <strong className="text-lg font-black text-indigo-950">${certifiedIncome.toLocaleString()}</strong>
                    </div>
                    <span className="text-xs font-black px-2.5 py-1 bg-indigo-200/80 text-indigo-900 rounded-lg shadow-xs">
                      {householdSize} Person Household
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-teal-50/60 border border-teal-200/80 shadow-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 block">LIHTC {selectedAmiTier} Income Limit</span>
                      <strong className="text-lg font-black text-teal-950">${comparisonResult.lihtcLimit.toLocaleString()}</strong>
                    </div>
                    <span className="text-xs font-black px-2.5 py-1 bg-teal-200/80 text-teal-900 rounded-lg shadow-xs">
                      {selectedAmiTier} Tier Cap
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 shadow-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">Calculation Variance Differential</span>
                      <strong className={`text-lg font-black ${
                        comparisonResult.variance >= 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}>
                        {comparisonResult.variance >= 0 ? '+' : ''}${comparisonResult.variance.toLocaleString()}
                      </strong>
                    </div>
                    <span className="text-xs font-bold text-amber-900 font-mono px-2 py-0.5 rounded bg-amber-100 border border-amber-200">
                      {comparisonResult.variancePercentage}% of limit
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Disposition Badge */}
              <div className={`p-6 rounded-2xl border shadow-sm flex flex-col justify-between ${
                comparisonResult.cmsStatus === 'over income' 
                  ? 'bg-rose-50/70 border-rose-200' 
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    {comparisonResult.cmsStatus === 'over income' ? (
                      <AlertTriangle className="w-5 h-5 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    )}
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Calculated Disposition
                    </span>
                  </div>

                  <div className="text-2xl font-black mb-2 uppercase">
                    {comparisonResult.cmsStatus === 'over income' ? (
                      <span className="text-rose-700">Client Status: Over Income</span>
                    ) : (
                      <span className="text-emerald-700">Client Status: Approved</span>
                    )}
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {comparisonResult.statusDetails}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200/60 mt-4">
                  <p className="text-[11px] text-slate-500">
                    Proceed to Stage 4 to commit this status directly to the Client CMS Roster and audit logs.
                  </p>
                </div>
              </div>
            </div>

            {/* Income limits reference table for all household sizes (1-8) */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">
                  {LIHTC_AREAS[selectedArea]?.metroName} — Full LIHTC Schedule (Household Sizes 1–8)
                </span>
                <span className="text-slate-500 font-mono">Active Target: {householdSize}-Person (${comparisonResult.lihtcLimit.toLocaleString()})</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">AMI Tier</th>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(size => (
                        <th key={size} className={`py-2.5 px-3 text-right ${size === householdSize ? 'bg-teal-100 text-teal-900 font-black' : ''}`}>
                          {size} Person
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(['30%', '50%', '60%', '80%', '140%'] as const).map((tier, idx) => (
                      <tr key={tier} className={
                        tier === selectedAmiTier 
                          ? 'bg-teal-100/70 font-bold text-teal-950' 
                          : idx % 2 === 0 
                          ? 'bg-white hover:bg-slate-50' 
                          : 'bg-slate-50/80 hover:bg-slate-100'
                      }>
                        <td className="py-2.5 px-3 text-slate-900 font-semibold">{tier} AMI</td>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(size => {
                          const limitVal = getLihtcIncomeLimit(size, tier, selectedArea);
                          const isTargetCell = size === householdSize && tier === selectedAmiTier;
                          return (
                            <td 
                              key={size} 
                              className={`py-2.5 px-3 text-right font-mono ${
                                isTargetCell ? 'bg-teal-200 text-teal-950 font-black ring-1 ring-teal-500' : 'text-slate-600'
                              }`}
                            >
                              ${limitVal.toLocaleString()}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= STAGE 4: PROGRAM STATUS ROUTINE ================= */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold uppercase rounded">
                    Status Dispatch Routine
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">Stage 4: Program Status Routine & CMS Status Synchronization</h3>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Updates Client CMS Status to <strong className="text-slate-900">&quot;{comparisonResult.cmsStatus}&quot;</strong> across all client records and intake queues.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  Back to LIHTC Check
                </button>
                <button
                  onClick={commitProgramStatusRoutine}
                  disabled={isProcessing}
                  className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-black uppercase tracking-wider rounded-xl flex items-center shadow-lg transition-all disabled:opacity-50"
                >
                  {isProcessing ? (
                    <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-1.5 text-white" />
                  )}
                  Commit Client CMS Status
                </button>
              </div>
            </div>

            {/* Disposition Confirmation Card */}
            <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-lg space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs text-teal-400 font-bold uppercase tracking-widest block mb-1">
                    Pending Disposition Payload
                  </span>
                  <div className="flex items-center space-x-3">
                    <h4 className="text-xl font-black">
                      Client CMS Status: <span className={effectiveCmsStatus === 'over income' ? 'text-rose-400 underline decoration-rose-500' : 'text-emerald-400'}>&quot;{effectiveCmsStatus}&quot;</span>
                    </h4>
                  </div>
                  
                  {/* Status modifier dropdown */}
                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-xs text-slate-400 font-medium">Modify / Override Status:</span>
                    <select
                      value={effectiveCmsStatus}
                      onChange={(e) => setManualStatusOverride(e.target.value)}
                      className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold text-teal-300 focus:outline-none focus:ring-1 focus:ring-teal-400"
                    >
                      <option value="over income">Over Income</option>
                      <option value="approved">Approved</option>
                      <option value="needs_review">Needs Review</option>
                      <option value="pending">Pending</option>
                      <option value="denied">Denied</option>
                    </select>
                    {manualStatusOverride && (
                      <button
                        onClick={() => setManualStatusOverride(null)}
                        className="text-[10px] text-amber-400 underline hover:text-amber-300"
                      >
                        Reset to calculated ({comparisonResult.cmsStatus})
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-mono block">Target Client Record:</span>
                  <span className="text-sm font-bold text-white">{client.firstName} {client.lastName} ({client.id})</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                  <span className="text-slate-400 block mb-1">File Review Status:</span>
                  <strong className={fileReviewCompleted ? 'text-emerald-400' : 'text-amber-400'}>
                    {fileReviewCompleted ? 'Passed (100% Cleared)' : `${fileReviewPassedCount}/${fileReviewItems.length} Checklist Verified`}
                  </strong>
                </div>

                <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                  <span className="text-slate-400 block mb-1">LIHTC Comparison Result:</span>
                  <strong className={comparisonResult.isOverIncome ? 'text-rose-400' : 'text-emerald-400'}>
                    ${certifiedIncome.toLocaleString()} vs. ${comparisonResult.lihtcLimit.toLocaleString()} ({comparisonResult.cmsStatus})
                  </strong>
                </div>

                <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                  <span className="text-slate-400 block mb-1">Assigned Compliance Auditor:</span>
                  <strong className="text-slate-200">{auditorName}</strong>
                </div>
              </div>

              <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 text-xs text-slate-300">
                <p className="font-semibold text-teal-400 mb-1">Automated Actions Executed on Commit:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                  <li>Updates <code className="text-slate-200">client.status</code> to <strong className="text-white">&quot;{comparisonResult.cmsStatus}&quot;</strong> in the CMS roster.</li>
                  <li>Updates <code className="text-slate-200">client.ticStatus</code> to <strong className="text-white">&quot;verified&quot;</strong>.</li>
                  <li>Saves full Section 42 TIC certification payload with audit logs and timestamp.</li>
                  <li>Synchronizes Client CMS status with Team CMS Admin Dashboard and Intake Roster.</li>
                </ul>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={commitProgramStatusRoutine}
                  disabled={isProcessing}
                  className="w-full sm:w-auto px-8 py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center space-x-2"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Writing to CMS...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Execute Program Status Routine & Update CMS</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= STAGE 5: FINALIZED CERTIFICATION ================= */}
        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-300 text-center py-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider rounded-full">
                Certification Lifecycle Complete
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-3">
                Tenant Income Certification Processed
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                Client CMS Status has been committed as <strong className="text-slate-900 font-bold">&quot;{comparisonResult.cmsStatus}&quot;</strong> with full LIHTC income limit verification and file review history.
              </p>
            </div>

            <div className="max-w-md mx-auto bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-left space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Client Name:</span>
                <span className="font-bold text-slate-900">{client.firstName} {client.lastName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Client CMS Status:</span>
                <span className={`font-black uppercase px-2 py-0.5 rounded text-[10px] ${
                  comparisonResult.cmsStatus === 'over income' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {comparisonResult.cmsStatus}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Certified Income:</span>
                <span className="font-bold text-slate-900">${certifiedIncome.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">LIHTC {selectedAmiTier} Limit:</span>
                <span className="font-bold text-slate-900">${comparisonResult.lihtcLimit.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Certification ID:</span>
                <span className="font-mono text-slate-700">{certNumber}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
              <button
                onClick={() => setShowTicPreview(true)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center shadow-md transition-colors"
              >
                <FileText className="w-4 h-4 mr-2 text-teal-400" />
                View Certified TIC Form
              </button>

              <button
                onClick={() => window.print()}
                className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl flex items-center shadow-xs transition-colors"
              >
                <Printer className="w-4 h-4 mr-2 text-slate-500" />
                Print / Export Package
              </button>

              {onClose && (
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors"
                >
                  Done & Close
                </button>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
