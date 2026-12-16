import React, { useMemo, useState, useEffect } from 'react';
import { User, CommissionRequest, TimeClockEntry, PayAdjustment } from '../types';
import * as emailService from '../services/emailService';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableW2Props {
  user: User;
  currentUser: User;
  onUpdateUser: (user: User) => void;
  commissions: CommissionRequest[];
  timeEntries: TimeClockEntry[];
  adjustments: PayAdjustment[];
  onClose: () => void;
}

const money = (val: number) => val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const Box: React.FC<{ 
    label: string; 
    value?: string | number; 
    className?: string; 
    sublabel?: string;
    isEditing?: boolean;
    onChange?: (val: string) => void;
}> = ({ label, value, className, sublabel, isEditing, onChange }) => (
    <div className={`border border-black p-1.5 flex flex-col h-full min-h-[45px] ${className}`}>
        <div className="flex justify-between items-start mb-0.5">
            <span className="text-[7px] font-black leading-none uppercase">{label}</span>
            {sublabel && <span className="text-[6px] italic leading-none">{sublabel}</span>}
        </div>
        <div className="flex-1 flex items-center">
            {isEditing ? (
                <input 
                    type="number" 
                    step="0.01" 
                    value={value || ''} 
                    onChange={e => onChange?.(e.target.value)}
                    className="w-full bg-blue-50 border border-blue-200 rounded px-1 font-bold text-[11px] text-black outline-none focus:ring-1 focus:ring-blue-500"
                />
            ) : (
                <span className="font-bold text-[11px] text-black uppercase truncate">{value != null ? value : ''}</span>
            )}
        </div>
    </div>
);

const PrintableW2: React.FC<PrintableW2Props> = ({ user, currentUser, onUpdateUser, commissions, timeEntries, adjustments, onClose }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  
  const [editWages, setEditWages] = useState(user.w2WagesOverride?.toString() || '');
  const [editFedTax, setEditFedTax] = useState(user.w2FedTaxOverride?.toString() || '');
  const [editSocSec, setEditSocSec] = useState(user.w2SocSecOverride?.toString() || '');
  const [editMedicare, setEditMedicare] = useState(user.w2MedicareOverride?.toString() || '');

  const currentYear = new Date().getFullYear();

  const stats = useMemo(() => {
    const yearStart = new Date(currentYear, 0, 1);
    const yearEnd = new Date(currentYear, 11, 31, 23, 59, 59);

    const filteredTime = timeEntries.filter(e => {
        const d = new Date(e.date);
        return d >= yearStart && d <= yearEnd;
    });
    const filteredComms = commissions.filter(c => {
        const d = new Date(c.serviceDate);
        return (c.status === 'Approved' || c.status === 'Paid') && d >= yearStart && d <= yearEnd;
    });
    const filteredAdjs = adjustments.filter(a => {
        const d = new Date(a.date);
        return d >= yearStart && d <= yearEnd;
    });

    const totalHours = filteredTime.reduce((sum, e) => {
      if (e.isManualTenure && e.manualDuration) return sum + e.manualDuration;
      if (e.timeOut) {
          const ms = new Date(e.timeOut).getTime() - new Date(e.timeIn).getTime();
          return sum + (ms / (1000 * 60 * 60));
      }
      return sum;
    }, 0);

    const ledgerGross = (totalHours * (user.hourlyRate || 0)) + 
                      filteredComms.reduce((s, c) => s + c.amount, 0) +
                      filteredAdjs.reduce((s, a) => s + (a.type === 'Deduction' ? -a.amount : a.amount), 0);

    const isW2 = user.employmentType !== 'Contract Employee';
    
    // Automated Tax Calculation based on Elections
    const w9 = user.w9Data;
    const electionStatus = w9?.filingStatus || 'Single';
    const electionDependents = w9?.dependents || 0;

    const calcWages = ledgerGross;
    let calcFedTax = 0;
    let calcSocSec = 0;
    let calcMedicare = 0;

    if (isW2 && calcWages > 0) {
        let fedRate = 0.12; 
        if (electionStatus === 'Married Filing Jointly') fedRate = 0.10;
        else if (electionStatus === 'Head of Household') fedRate = 0.11;

        const depCredit = electionDependents * 0.005;
        fedRate = Math.max(0.05, fedRate - depCredit);

        calcFedTax = calcWages * fedRate;
        calcSocSec = calcWages * 0.062;
        calcMedicare = calcWages * 0.0145;
    }

    return {
      ledgerWages: calcWages,
      ledgerFedTax: calcFedTax,
      ledgerSocSec: calcSocSec,
      ledgerMedicare: calcMedicare,
      isW2,
      electionStatus,
      electionDependents
    };
  }, [user, commissions, timeEntries, adjustments, currentYear]);

  // Current effective values (Override || Ledger)
  const displayWages = isEditing ? parseFloat(editWages) : (user.w2WagesOverride ?? stats.ledgerWages);
  const displayFedTax = isEditing ? parseFloat(editFedTax) : (user.w2FedTaxOverride ?? stats.ledgerFedTax);
  const displaySocSec = isEditing ? parseFloat(editSocSec) : (user.w2SocSecOverride ?? stats.ledgerSocSec);
  const displayMedicare = isEditing ? parseFloat(editMedicare) : (user.w2MedicareOverride ?? stats.ledgerMedicare);

  const handleEditClick = () => {
    setShowPinModal(true);
    setPinError('');
    setPinInput('');
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === (currentUser.pin || '0000')) {
        setIsEditing(true);
        setShowPinModal(false);
        setEditWages(displayWages.toString());
        setEditFedTax(displayFedTax.toString());
        setEditSocSec(displaySocSec.toString());
        setEditMedicare(displayMedicare.toString());
    } else {
        setPinError('Invalid Security Identifier');
        setPinInput('');
    }
  };

  const handleSaveOverrides = () => {
      onUpdateUser({
          ...user,
          w2WagesOverride: editWages ? parseFloat(editWages) : undefined,
          w2FedTaxOverride: editFedTax ? parseFloat(editFedTax) : undefined,
          w2SocSecOverride: editSocSec ? parseFloat(editSocSec) : undefined,
          w2MedicareOverride: editMedicare ? parseFloat(editMedicare) : undefined,
      });
      setIsEditing(false);
      alert("W-2 Financial Overrides synchronized to Personnel Ledger.");
  };

  const handleExecutePrint = async () => {
    setIsGenerating(true);
    try {
      const exported = await exportElementToPdf('w2-form-render', `W2-${currentYear}-${user.empId}.pdf`);
      if (!exported) {
        window.print();
      }
    } catch (e) {
      try { window.print(); } catch (err) { console.error("Print fail", err); }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    await exportElementToPdf('w2-form-render', `W2-${currentYear}-${user.empId}`);
    setIsGenerating(false);
  };

  if (!stats.isW2) {
    return (
        <div className="fixed inset-0 bg-slate-900/90 z-[5000] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white p-12 rounded-[2.5rem] shadow-2xl max-w-md text-center border-t-8 border-blue-600 max-h-[90vh] overflow-y-auto">
                <div className="text-6xl mb-6">📄</div>
                <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-4">Tax Classification Alert</h3>
                <p className="text-slate-500 font-medium leading-relaxed mb-8">
                    Our records indicate you are currently classified as a <span className="font-bold text-slate-900">{user.employmentType}</span>. 
                    W-2 statements are only issued to statutory employees. Your <span className="font-bold">1099-NEC</span> form will be available in the Tax Center by Jan 31st.
                </p>
                <button onClick={onClose} className="w-full py-4 bg-slate-900 text-white font-black rounded-xl uppercase tracking-widest text-xs">Acknowledge</button>
            </div>
        </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-900/95 z-[5000] flex flex-col items-center justify-start p-4 py-10 backdrop-blur-md overflow-y-auto">
        {showPinModal && (
            <div className="fixed inset-0 bg-slate-900/80 z-[6000] flex items-center justify-center p-4 backdrop-blur-sm">
                <form onSubmit={handlePinSubmit} className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-sm text-center border-t-[12px] border-blue-600 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
                    <div className="text-5xl mb-6">🔒</div>
                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">Vault Access</h3>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-10 leading-relaxed">HR Authorization Required to Edit Financials</p>
                    <input
                        type="password" pattern="\d*" maxLength={4} value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full p-4 border-2 border-slate-100 rounded-3xl text-center text-4xl tracking-[0.5em] font-mono bg-slate-50 focus:border-blue-600 focus:ring-0 outline-none transition-all shadow-inner"
                        autoFocus placeholder="••••"
                    />
                    {pinError && <p className="text-rose-500 text-[10px] font-black uppercase tracking-widest mt-6 animate-pulse">{pinError}</p>}
                    <div className="flex justify-center gap-4 mt-12">
                        <button type="button" onClick={() => setShowPinModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200">Abort</button>
                        <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg hover:bg-blue-700">Verify</button>
                    </div>
                </form>
            </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 mb-6 print-hide shrink-0">
            <button onClick={handleExecutePrint} className="py-3 px-6 bg-indigo-700 text-white font-black rounded-xl shadow-xl hover:bg-indigo-800 transition-all uppercase tracking-widest text-xs flex items-center gap-2 shrink-0">
                🖨️ Execute Print / Save PDF
            </button>
            {isEditing ? (
                <button onClick={handleSaveOverrides} className="py-3 px-6 bg-emerald-600 text-white font-black rounded-xl shadow-xl hover:bg-emerald-700 transition-all uppercase tracking-widest text-xs flex items-center gap-2 shrink-0">
                    💾 Save Financial Overrides
                </button>
            ) : (
                <button onClick={handleDownload} disabled={isGenerating} className="py-3 px-6 bg-blue-600 text-white font-black rounded-xl shadow-xl hover:bg-blue-700 transition-all uppercase tracking-widest text-xs flex items-center gap-2 shrink-0">
                    {isGenerating ? 'Compiling Document...' : '📥 Save PDF File'}
                </button>
            )}
            {!isEditing && currentUser.role === 'admin' && (
                <button onClick={handleEditClick} className="py-3 px-8 bg-slate-800 text-white font-black rounded-xl shadow-xl hover:bg-slate-900 transition-all uppercase tracking-widest text-xs flex items-center gap-2 shrink-0">
                    ✏️ Edit W-2 Info
                </button>
            )}
            <button onClick={onClose} className="py-3 px-8 bg-white text-slate-900 font-black rounded-xl border border-slate-300 shadow-md hover:bg-slate-50 transition-all uppercase tracking-widest text-xs max-h-[90vh] overflow-y-auto shrink-0">
                {isEditing ? 'Cancel Editing' : 'Close Preview'}
            </button>
        </div>

        <div id="w2-form-render" className="bg-white p-10 shadow-2xl relative shrink-0" style={{ width: '8.5in', minHeight: '5.5in', fontFamily: 'Arial, sans-serif' }}>
            <div className="flex justify-between items-end mb-4 border-b-2 border-black pb-2">
                <div className="flex items-center gap-4">
                    <span className="text-5xl font-black tracking-tighter">W-2</span>
                    <div className="text-[8px] font-bold uppercase leading-tight">
                        Wage and Tax<br/>Statement
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-4xl font-black font-serif italic">{currentYear}</span>
                    <p className="text-[7px] font-bold uppercase">Department of the Treasury—Internal Revenue Service</p>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-px bg-black border border-black">
                <Box label="a Employee's social security number" value={`***-**-${user.w9Data?.ssn.slice(-4) || 'XXXX'}`} className="col-span-4 bg-white" />
                <Box label="b Employer identification number (EIN)" value="84-3329102" className="col-span-4 bg-white" />
                <Box label="1 Wages, tips, other compensation" value={isEditing ? editWages : money(displayWages)} isEditing={isEditing} onChange={setEditWages} className="col-span-2 bg-white" />
                <Box label="2 Federal income tax withheld" value={isEditing ? editFedTax : money(displayFedTax)} isEditing={isEditing} onChange={setEditFedTax} className="col-span-2 bg-white" />

                <div className="col-span-8 bg-white p-2">
                    <p className="text-[7px] font-bold uppercase mb-1">c Employer's name, address, and ZIP code</p>
                    <p className="text-xs font-black uppercase">AMPCG LLP</p>
                    <p className="text-[10px] font-medium uppercase leading-tight">Corporate Administrative Division<br/>Dallas, TX 75201</p>
                </div>
                <Box label="3 Social security wages" value={money(displayWages)} className="col-span-2 bg-white" />
                <Box label="4 Social security tax withheld" value={isEditing ? editSocSec : money(displaySocSec)} isEditing={isEditing} onChange={setEditSocSec} className="col-span-2 bg-white" />

                <Box label="d Control number" value={`SYS-${user.empId}-${currentYear}`} className="col-span-4 bg-white" />
                <Box label="5 Medicare wages and tips" value={money(displayWages)} className="col-span-4 bg-white" />
                <Box label="6 Medicare tax withheld" value={isEditing ? editMedicare : money(displayMedicare)} isEditing={isEditing} onChange={setEditMedicare} className="col-span-2 bg-white" />
                <Box label="7 Social security tips" value="0.00" className="col-span-2 bg-white" />

                <div className="col-span-8 bg-white p-2">
                    <p className="text-[7px] font-bold uppercase mb-1">e Employee's first name and initial, last name</p>
                    <p className="text-sm font-black uppercase">{user.name}</p>
                    <p className="text-[7px] font-bold uppercase mt-2 mb-1">f Employee's address and ZIP code</p>
                    <p className="text-[10px] font-medium uppercase leading-tight">{user.w9Data?.address || 'On File'}<br/>{user.w9Data?.cityStateZip || ''}</p>
                </div>
                <Box label="8 Allocated tips" value="0.00" className="col-span-2 bg-white" />
                <Box label="9 Verification code" value="" className="col-span-2 bg-white" />
                <Box label="10 Dependent care benefits" value="0.00" className="col-span-2 bg-white border-t-0" />
                <Box label="11 Nonqualified plans" value="0.00" className="col-span-2 bg-white border-t-0" />
            </div>

            <div className="grid grid-cols-12 gap-px bg-black border border-black border-t-0">
                <div className="col-span-8 bg-white p-2 flex justify-between h-[60px]">
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <span className="text-[6px] font-bold">Statutory<br/>employee</span>
                            <div className={`w-3 h-3 border border-black mt-1 flex items-center justify-center`}>
                                {(user.employmentType === 'Salaried Employee' || user.employmentType === 'Commission Based Employee') && 'X'}
                            </div>
                        </div>
                        <div className="flex flex-col items-center">
                            <span className="text-[6px] font-bold">Retirement<br/>plan</span>
                            <div className="w-3 h-3 border border-black mt-1"></div>
                        </div>
                        <div className="flex flex-col items-center">
                            <span className="text-[6px] font-bold">Third-party<br/>sick pay</span>
                            <div className="w-3 h-3 border border-black mt-1"></div>
                        </div>
                    </div>
                    <div className="text-right flex flex-col justify-center">
                         <p className="text-[7px] font-black uppercase">Elections Context:</p>
                         <p className="text-[9px] font-bold">{stats.electionStatus} • {stats.electionDependents} DEP</p>
                    </div>
                </div>
                <Box label="12a" value="" className="col-span-4 bg-white" sublabel="Code" />
                <Box label="13 State" value="TX" className="col-span-2 bg-white border-t-0" />
                <Box label="14 State wages" value={money(displayWages)} className="col-span-3 bg-white border-t-0" />
                <Box label="15 State income tax" value="0.00" className="col-span-3 bg-white border-t-0" />
                <Box label="16 Local wages" value="0.00" className="col-span-4 bg-white border-t-0" />
            </div>

            <div className="mt-8 flex justify-between items-center opacity-40 grayscale">
                <video 
                    src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                    autoPlay 
                    loop 
                    muted 
                    playsInline
                    className="h-16 w-auto rounded-xl" 
                />
                <p className="text-[7px] font-black uppercase tracking-[0.4em]">Certified Digital Record • v11.46 SECURE</p>
            </div>
            
            <div className="mt-10 border-t border-black pt-4">
                <div dangerouslySetInnerHTML={{ __html: emailService.generateFormSignature(currentUser) }} />
            </div>

            {/* WATERMARK */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03]">
                <div className="text-[140px] font-black text-black border-[15px] border-black p-20 rounded-full">AUDITED</div>
            </div>
        </div>
    </div>
  );
};

export default PrintableW2;