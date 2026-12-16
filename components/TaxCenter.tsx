import React, { useState, useMemo } from 'react';
import { User, ManagedFile } from '../types';
import { blobToBase64, generateFormSignature } from '../services/emailService';

interface TaxCenterProps {
  user: User;
  onClose: () => void;
  onSaveTaxRecord: (file: ManagedFile) => void;
}

interface ClientTaxData {
    firstName: string;
    lastName: string;
    ssn: string;
    dob: string;
    filingStatus: 'Single' | 'Married Filing Jointly' | 'Married Filing Separately' | 'Head of Household';
    address: string;
    phone: string;
    email: string;
    w2Income: number;
    interestIncome: number;
    dividendIncome: number;
    businessIncome: number;
    otherIncome: number;
    withholding: number;
    estimatedPayments: number;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const FormInput: React.FC<{ label: string; value: any; onChange: (val: string) => void; type?: string; placeholder?: string; }> = ({ label, value, onChange, type = "text", placeholder }) => (
    <div className="flex flex-col gap-1.5">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">{label}</label>
        <input 
            type={type} 
            value={value} 
            onChange={e => onChange(e.target.value)} 
            placeholder={placeholder}
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
        />
    </div>
);

const TaxCenter: React.FC<TaxCenterProps> = ({ user, onClose, onSaveTaxRecord }) => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<ClientTaxData>({
    firstName: '', lastName: '', ssn: '', dob: '', filingStatus: 'Single', address: '', phone: '', email: '',
    w2Income: 0, interestIncome: 0, dividendIncome: 0, businessIncome: 0, otherIncome: 0,
    withholding: 0, estimatedPayments: 0
  });

  const taxCalculations = useMemo(() => {
    const gross = formData.w2Income + formData.interestIncome + formData.dividendIncome + formData.businessIncome + formData.otherIncome;
    const payments = formData.withholding + formData.estimatedPayments;
    const standardDeduction = 14600;
    const ssTax = formData.w2Income * 0.062;
    const medicareTax = formData.w2Income * 0.0145;
    const taxableIncome = Math.max(0, gross - standardDeduction);
    let federalTax = 0;
    if (taxableIncome > 0) {
        if (taxableIncome <= 11600) federalTax = taxableIncome * 0.10;
        else if (taxableIncome <= 47150) federalTax = 1160 + (taxableIncome - 11600) * 0.12;
        else if (taxableIncome <= 100525) federalTax = 5426 + (taxableIncome - 47150) * 0.22;
        else if (taxableIncome <= 191950) federalTax = 17168.50 + (taxableIncome - 100525) * 0.24;
        else federalTax = 39110.50 + (taxableIncome - 191950) * 0.32;
    }
    const totalLiability = federalTax + ssTax + medicareTax;
    const balance = totalLiability - payments;
    return { gross, taxableIncome, standardDeduction, payments, ssTax, medicareTax, federalTax, totalLiability, balance };
  }, [formData]);

  const handleUpdate = (field: keyof ClientTaxData, value: any) => setFormData(prev => ({ ...prev, [field]: value }));

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('tax-worksheet-printable');
    if (input) {
        try {
            const canvas = await html2canvas(input, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
            const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 8.5, 11);
            const pdfBlob = pdf.output('blob');
            const b64 = await blobToBase64(pdfBlob);
            const file: ManagedFile = {
                id: `tax-ret-${Date.now()}`,
                name: `TAX-ASSIST-${formData.lastName}-${formData.firstName}-${new Date().getFullYear()}.pdf`,
                type: 'application/pdf',
                size: pdfBlob.size,
                content: `data:application/pdf;base64,${b64}`,
                parentId: null
            };
            onSaveTaxRecord(file);
            setStep(4);
        } catch (e) {
            alert("Administrative Document Generation Error.");
        }
    }
    setIsSubmitting(false);
  };

  return (
    <div className="bg-slate-50 rounded-[2.5rem] shadow-2xl w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-fade-in-fast font-sans">
      <header className="p-8 border-b bg-white flex justify-between items-center flex-shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-6">
            <div className="bg-indigo-600 text-white p-4 rounded-3xl shadow-xl font-black text-xl flex items-center justify-center w-16 h-16">TAX</div>
            <div>
                <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Client Tax Preparation Node</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] mt-2">Regulatory Assistance Module v11.46</p>
            </div>
        </div>
        <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-2">
                {[1, 2, 3].map(s => (
                    <div key={s} className="flex items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-black transition-all ${step === s ? 'bg-indigo-600 text-white shadow-lg scale-110' : step > s ? 'bg-emerald-50 text-white' : 'bg-slate-200 text-slate-500'}`}>
                            {step > s ? '✓' : s}
                        </div>
                        {s < 3 && <div className={`w-12 h-1 ${step > s ? 'bg-emerald-500' : 'bg-slate-200'}`} />}
                    </div>
                ))}
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-colors">&times;</button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-slate-100/30">
        {step === 1 && (
            <div className="max-w-4xl mx-auto space-y-12 animate-fade-in-fast">
                <div className="text-center">
                    <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tight">Phase I: Identity Discovery</h2>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Primary Taxpayer Identification Details</p>
                </div>
                <div className="bg-white p-12 rounded-[3.5rem] shadow-xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[90vh] overflow-y-auto">
                    <FormInput label="First Name" value={formData.firstName} onChange={v => handleUpdate('firstName', v)} placeholder="Legal First Name" />
                    <FormInput label="Last Name" value={formData.lastName} onChange={v => handleUpdate('lastName', v)} placeholder="Legal Last Name" />
                    <FormInput label="TIN / SSN / ITIN" value={formData.ssn} onChange={v => handleUpdate('ssn', v)} placeholder="000-00-0000" />
                    <FormInput label="Date of Birth" value={formData.dob} onChange={v => handleUpdate('dob', v)} type="date" />
                    <div className="md:col-span-2"><FormInput label="Mailing Address" value={formData.address} onChange={v => handleUpdate('address', v)} placeholder="Street, City, State, ZIP" /></div>
                </div>
                <div className="flex justify-end pt-8">
                    <button onClick={() => setStep(2)} disabled={!formData.firstName || !formData.lastName} className="py-5 px-16 bg-indigo-600 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-xs disabled:opacity-30">Continue to Revenue Ledger</button>
                </div>
            </div>
        )}
        {step === 2 && (
            <div className="max-w-4xl mx-auto space-y-12 animate-fade-in-fast">
                <div className="text-center">
                    <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tight">Phase II: Revenue & Credits</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-white p-10 rounded-[3.5rem] shadow-xl border border-slate-100 space-y-6 max-h-[90vh] overflow-y-auto">
                        <FormInput label="W-2 Earnings" value={formData.w2Income} onChange={v => handleUpdate('w2Income', parseFloat(v) || 0)} type="number" />
                    </div>
                </div>
                <div className="flex justify-between pt-8">
                    <button onClick={() => setStep(1)} className="py-5 px-10 bg-white text-slate-400 border border-slate-200 font-black rounded-2xl uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all">Back</button>
                    <button onClick={() => setStep(3)} className="py-5 px-16 bg-indigo-600 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-xs">Finalize Document</button>
                </div>
            </div>
        )}
        {step === 3 && (
            <div className="max-w-4xl mx-auto space-y-12 animate-fade-in-fast">
                <div id="tax-worksheet-printable" className="bg-white p-12 shadow-2xl relative overflow-hidden" style={{ minHeight: '11in', width: '100%', fontFamily: 'serif', color: '#000', backgroundColor: '#ffffff' }}>
                    <div dangerouslySetInnerHTML={{ __html: generateFormSignature(user) }} />
                </div>
                <div className="flex justify-between pt-12">
                    <button onClick={() => setStep(2)} className="py-5 px-10 bg-white text-slate-400 border border-slate-200 font-black rounded-2xl uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all">Previous</button>
                    <button onClick={handleFinalSubmit} disabled={isSubmitting} className="py-5 px-20 bg-emerald-600 text-white font-black rounded-2xl shadow-2xl hover:bg-emerald-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs">
                        {isSubmitting ? 'Processing...' : 'Confirm & Archive'}
                    </button>
                </div>
            </div>
        )}
        {step === 4 && (
            <div className="max-w-2xl mx-auto text-center py-24 animate-fade-in-fast">
                <button onClick={onClose} className="w-full max-w-sm py-6 bg-slate-900 text-white font-black rounded-[2rem] shadow-2xl hover:bg-black uppercase tracking-[0.4em] text-xs">Return to Dashboard</button>
            </div>
        )}
      </div>

      <footer className="p-6 bg-white border-t text-center text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] flex-shrink-0">
          AMPCAP COMPLIANCE DISPATCH NODE • PROJECT REVENUE INTAKE • SECURE INFRASTRUCTURE
      </footer>
    </div>
  );
};

export default TaxCenter;