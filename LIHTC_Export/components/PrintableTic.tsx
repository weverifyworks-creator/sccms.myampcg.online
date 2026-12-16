
import React, { useState, useMemo } from 'react';
import { LihtcTicFormData, LihtcProperty, ManagedFile, LihtcDocument, IncomeWorksheetData, IncomeWorksheetSource } from '../types';

interface PrintableTicProps {
  ticData: LihtcTicFormData;
  doc?: LihtcDocument;
  properties: LihtcProperty[];
  onClose: () => void;
  onFileCreated?: (file: ManagedFile, ticData: LihtcTicFormData, docIdToUpdate?: string | null) => void;
  onEdit?: (docOrData: LihtcDocument | LihtcTicFormData) => void;
  docId?: string | null;
  isSupervisorReview?: boolean;
  onSupervisorReview?: (doc: LihtcDocument, newStatus: 'Approved' | 'Awaiting Corrections' | 'Denied', notes: string) => void;
  onStartSubsidySync?: (ticData: LihtcTicFormData) => void;
}

const HUD_LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Seal_of_the_United_States_Department_of_Housing_and_Urban_Development.svg/512px-Seal_of_the_United_States_Department_of_Housing_and_Urban_Development.svg.png';

// --- STYLING & HELPER COMPONENTS ---

const money = (val: number | undefined | null) => val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';
const Checkbox: React.FC<{ checked: boolean, className?: string, children?: React.ReactNode }> = ({ checked, className, children }) => <div className={`flex items-center gap-1 text-xs ${className}`} style={{ color: 'black' }}><div className={`w-3 h-3 border border-black flex items-center justify-center bg-white`}>{checked && <span className="font-bold text-xs" style={{ color: '#00008B' }}>X</span>}</div>{children}</div>;
const Th: React.FC<{children: React.ReactNode, className?: string}> = ({ children, className }) => <th className={`border border-black p-0.5 text-center font-bold bg-gray-200 align-middle text-black ${className}`} style={{fontSize: '7px', lineHeight: '1.1', color: 'black' }}>{children}</th>;
const Td: React.FC<{children?: React.ReactNode, className?: string, isAmount?: boolean, colSpan?: number}> = ({ children, className, isAmount, colSpan }) => <td colSpan={colSpan} className={`border border-black px-1 h-4 align-middle ${isAmount ? 'text-right' : ''} font-semibold text-blue-900 ${className}`} style={{fontSize: '9px', color: '#00008B'}}>{children === 0 && isAmount ? money(0) : children || <>&nbsp;</>}</td>;
const InputBox: React.FC<{label: string, value?: string | number, className?: string}> = ({label, value, className}) => <div className={`border border-black p-0.5 ${className}`}><div style={{fontSize: '6px', color: '#000000'}} className="text-black font-bold">{label}</div><div className="font-bold text-xs h-4 text-blue-900" style={{color: '#00008B'}}>{value}</div></div>;

const Page: React.FC<{ pageNumber: number | string, children: React.ReactNode, isFinal: boolean, status?: string }> = ({ pageNumber, children, isFinal, status }) => (
    <div className="tic-page relative bg-white p-4 text-black" style={{ width: '8.5in', minHeight: '11in', display: 'flex', flexDirection: 'column', pageBreakAfter: 'always', color: 'black', backgroundColor: '#ffffff' }}>
        {!isFinal && <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"><span className="text-9xl font-bold text-red-500 opacity-10 transform -rotate-45 select-none">DRAFT</span></div>}
        {status === 'Approved' && (
            <div className="absolute top-20 right-10 pointer-events-none z-20 transform rotate-12 border-4 border-green-600 rounded-lg p-2 opacity-80">
                <div className="text-green-600 text-4xl font-black uppercase tracking-widest border-2 border-green-600 p-2">APPROVED</div>
                <div className="text-green-600 text-xs font-bold text-center mt-1">COMPLIANCE DEPT</div>
            </div>
        )}
        <div className="relative z-0 flex-grow flex flex-col">{children}</div>
        <div className="flex justify-between items-center text-xs mt-auto pt-2" style={{ color: 'black' }}>
            <span>Revised October 9, 2025</span>
            <span>Page {pageNumber}</span>
        </div>
    </div>
);

const SupervisorReviewModal: React.FC<{
    onClose: () => void;
    onSubmit: (notes: string, action: 'Approved' | 'Awaiting Corrections' | 'Denied') => void;
    action: 'Approved' | 'Correction' | 'Denied';
}> = ({ onClose, onSubmit, action }) => {
    const [notes, setNotes] = useState('');
    const title = action === 'Approved' ? 'Approve TIC' : action === 'Correction' ? 'Request Correction' : 'Deny TIC';
    const buttonClass = action === 'Approved' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700';
    const finalAction = action === 'Approved' ? 'Approved' : (action === 'Correction' ? 'Awaiting Corrections' : 'Denied');
    const notePrefix = action === 'Correction' ? '[CORRECTION REQUESTED]: ' : '';
    
    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
            <h2 className="text-lg font-bold text-black mb-4">{title}</h2>
            <p className="text-sm text-black mb-2">Please provide comments for this action. They will be logged in the document's history.</p>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4} className="w-full p-2 border rounded-md text-black" placeholder={action === 'Correction' ? "e.g., Missing signature on page 2..." : "e.g., All documents verified and approved."} required />
            <div className="flex justify-end gap-4 mt-4">
              <button onClick={onClose} className="py-2 px-4 bg-gray-200 rounded-md text-black">Cancel</button>
              <button onClick={() => onSubmit(notePrefix + notes, finalAction)} disabled={!notes.trim()} className={`py-2 px-4 text-white rounded-md ${buttonClass} disabled:bg-gray-400`}>Confirm</button>
            </div>
          </div>
        </div>
    );
};

const WorksheetPage: React.FC<{ worksheet: IncomeWorksheetData, isFinal: boolean, status?: string }> = ({ worksheet, isFinal, status }) => {
    const getCalculationDetails = (src: IncomeWorksheetSource) => {
        const amount = src.amount;
        const frequency = src.frequency;
        
        if (frequency === 'Hourly') {
            const hours = src.hoursPerWeek || 0;
            const annual = amount * hours * 52;
            const calculationString = `${money(amount)}/hr × ${hours} hrs/wk × 52 wks`;
            return { calculation: calculationString, annual };
        }
        
        const multiplier = 
            frequency === 'Weekly' ? 52 :
            frequency === 'Bi-Weekly' ? 26 :
            frequency === 'Semi-Monthly' ? 24 :
            frequency === 'Monthly' ? 12 : 
            1; // Annually
            
        const annual = amount * multiplier;
        const calculationString = `${money(amount)} × ${multiplier}`;
        
        return { calculation: calculationString, annual };
    };

    return (
        <Page pageNumber={`WS-${worksheet.memberId.slice(-4)}`} isFinal={isFinal} status={status}>
             <div className="flex justify-between items-start text-xs mb-4 border-b pb-2" style={{ color: 'black' }}>
                 <div><img src={HUD_LOGO_URL} alt="HUD Logo" className="h-8 w-auto" /></div>
                 <div className="text-right font-bold text-lg">INCOME CALCULATION WORKSHEET</div>
             </div>
            
            <div className="mb-6 p-4 border border-black bg-gray-100 rounded text-black">
                <div className="grid grid-cols-2 gap-4 text-sm text-black">
                    <div><strong>Household Member:</strong> <span className="text-lg block font-bold text-blue-900" style={{ color: '#00008B' }}>{worksheet.memberName}</span></div>
                    <div className="text-right"><strong>Date:</strong> <span className="block font-bold text-blue-900" style={{ color: '#00008B' }}>{new Date(worksheet.createdAt).toLocaleDateString()}</span></div>
                </div>
            </div>

            <table className="w-full border-collapse border border-black text-xs mb-8 text-black">
                <thead>
                    <tr className="bg-gray-200 text-black">
                        <th className="border border-black p-2 text-left">Source of Income</th>
                        <th className="border border-black p-2 text-right">Base Amount</th>
                        <th className="border border-black p-2 text-center">Frequency / Details</th>
                        <th className="border border-black p-2 text-center">Calculation</th>
                        <th className="border border-black p-2 text-right">Annual Income</th>
                    </tr>
                </thead>
                <tbody>
                    {worksheet.incomeSources.map(src => {
                        const { calculation, annual } = getCalculationDetails(src);
                        return (
                            <tr key={src.id}>
                                <td className="border border-black p-2 font-medium text-blue-900" style={{ color: '#00008B' }}>{src.source}</td>
                                <td className="border border-black p-2 text-right text-blue-900" style={{ color: '#00008B' }}>{money(src.amount)}</td>
                                <td className="border border-black p-2 text-center text-blue-900" style={{ color: '#00008B' }}>{src.frequency === 'Hourly' ? `${src.frequency} (${src.hoursPerWeek} hrs/wk)` : src.frequency}</td>
                                <td className="border border-black p-2 text-center font-mono text-blue-900" style={{ color: '#00008B' }}>{calculation}</td>
                                <td className="border border-black p-2 text-right font-bold text-blue-900" style={{ color: '#00008B' }}>{money(annual)}</td>
                            </tr>
                        );
                    })}
                </tbody>
                <tfoot>
                     <tr className="bg-gray-200 text-black">
                        <td colSpan={4} className="border border-black p-2 text-right font-bold">TOTAL ANNUAL INCOME</td>
                        <td className="border border-black p-2 text-right font-extrabold text-sm text-blue-900" style={{ color: '#00008B' }}>{money(worksheet.totalAnnualIncome)}</td>
                    </tr>
                </tfoot>
            </table>
            
            <div className="mt-auto text-xs text-gray-500">
                * This worksheet calculates annual income based on current pay rate and frequency. Used for TIC Part III.
            </div>
        </Page>
    );
};

const PrintableTic: React.FC<PrintableTicProps> = ({ ticData, doc, properties, onClose, onFileCreated, onEdit, docId, isSupervisorReview, onSupervisorReview, onStartSubsidySync }) => {
  const [showSupervisorModal, setShowSupervisorModal] = useState<'Approved' | 'Correction' | 'Denied' | null>(null);

  const { totalE, totalM, netFamilyAssetsN, imputedIncomeO, totalP, isOverIncome } = useMemo(() => {
    const calcTotalE = ticData.incomes.reduce((total, income) => {
      return total + income.employmentWages + income.socSecurityPensions + income.publicAssistance + income.otherIncome;
    }, 0);

    const calcTotalM = ticData.assets.reduce((sum, asset) => sum + (asset.cashValue * (asset.ai || 0)), 0);
    const calcNetFamilyAssetsN = (ticData.totalNonNecessaryPersonalProperty || 0) + ticData.assets.reduce((sum, a) => sum + (a.cd !== 'C' ? a.cashValue : 0), 0);
    const calcImputedIncomeO = calcNetFamilyAssetsN > 5000 ? calcNetFamilyAssetsN * 0.02 : 0;
    const calcTotalP = calcTotalM + calcImputedIncomeO;
    const calcTotalAnnualIncome = calcTotalE + calcTotalP;

    return {
        totalE: calcTotalE,
        totalM: calcTotalM,
        netFamilyAssetsN: calcNetFamilyAssetsN,
        imputedIncomeO: calcImputedIncomeO,
        totalP: calcTotalP,
        isOverIncome: ticData.currentIncomeLimit > 0 && calcTotalAnnualIncome > ticData.currentIncomeLimit,
    };
  }, [ticData]);


  const handleFileCreation = async () => {
    if (onFileCreated) {
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('printable-tic-area');
        if (!input) return;

        const pages = input.querySelectorAll('.tic-page');
        const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
        
        for (let i = 0; i < pages.length; i++) {
            if (i > 0) pdf.addPage();
            const canvas = await html2canvas(pages[i] as HTMLElement, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
        }

        const pdfBlob = pdf.output('blob');
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob);
        reader.onloadend = () => {
            const base64data = reader.result as string;
            const dummyFile: ManagedFile = {
                id: `file-${Date.now()}`,
                name: `TIC-${ticData.propertyName.replace(/\s/g, '_')}-${ticData.unitNumber}.pdf`,
                type: 'application/pdf',
                size: pdfBlob.size,
                content: base64data,
                parentId: null,
            };
            onFileCreated(dummyFile, ticData, doc?.id || docId || undefined);
        }
    }
  };
  
  const handleSupervisorSubmit = (notes: string, action: 'Approved' | 'Awaiting Corrections' | 'Denied') => {
      if(onSupervisorReview && doc) {
          onSupervisorReview(doc, action, notes);
      }
      setShowSupervisorModal(null);
  };
  
  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-blue-800 max-h-[90vh] flex flex-col">
        <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
            <h1 className="text-2xl font-bold text-gray-800">Preview TIC</h1>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </header>
        <div className="flex-1 overflow-y-auto bg-gray-300 p-4" id="printable-tic-area">
          <Page pageNumber={1} isFinal={!!doc?.fileId} status={doc?.status}>
             <div className="flex justify-between items-start text-xs mb-1" style={{ color: 'black' }}>
                 <div><img src={HUD_LOGO_URL} alt="HUD Logo" className="h-10 w-auto" /></div>
                 <div className="text-center font-bold">TENANT INCOME CERTIFICATION<br/>U.S. Department of Housing and Urban Development<br/>Office of Housing</div>
                 <div className="text-right">OMB Approval No. 2502-0204<br/>(exp. 11/30/2026)</div>
             </div>
             <div className="text-center text-xs" style={{fontSize: '7px', color: 'black'}}>Public reporting burden...</div>
             <div className="border border-black p-1 text-center font-bold text-xs bg-gray-200 mt-1" style={{ color: 'black' }}>Check one: <Checkbox checked={ticData.certificationOption === 'Initial Certification'}>Initial Certification</Checkbox> <Checkbox checked={ticData.certificationOption === 'Recertification'}>Recertification (Annual)</Checkbox> <Checkbox checked={ticData.certificationOption === 'Other'}>Other: <span style={{ color: '#00008B' }} className="text-blue-900">{ticData.otherTransferUnit}</span></Checkbox></div>
             <div className="grid grid-cols-2 text-xs mt-1" style={{ color: 'black' }}><div>Effective Date: <span className="font-bold text-blue-900" style={{ color: '#00008B' }}>{ticData.effectiveDate}</span></div><div className="text-right">Move-in Date: <span className="font-bold text-blue-900" style={{ color: '#00008B' }}>{ticData.moveInDate}</span></div></div>

             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART I: DEVELOPMENT DATA</div>
             <div className="grid grid-cols-4 border-t border-l border-r border-black"><InputBox label="A. Property Name" value={ticData.propertyName} /><InputBox label="B. County" value={ticData.county} /><InputBox label="C. BIN #" value={ticData.bin} /><InputBox label="D. CMTS #" value={ticData.cmts} /></div>
             <div className="grid grid-cols-4 border-t border-l border-r border-black"><InputBox label="E. Unit #" value={ticData.unitNumber} /><InputBox label="F. # Bedrooms" value={ticData.bedrooms} /><InputBox label="G. Address" value={ticData.address} className="col-span-2" /></div>
             
             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART II: HOUSEHOLD COMPOSITION</div>
             <table className="w-full border-collapse border border-black text-xs">
                 <thead><tr><Th>#</Th><Th>LAST NAME, FIRST NAME, M.I.</Th><Th>RELATIONSHIP</Th><Th>DATE OF BIRTH</Th><Th>AGE</Th><Th>STUDENT<br/>(FT/PT/NA)</Th><Th>SSN/ALIEN REGISTRATION NO.</Th></tr></thead>
                 <tbody>
                     {Array.from({ length: 8 }).map((_, i) => {
                         const member = ticData.householdMembers[i];
                         const dob = member?.dob ? new Date(member.dob) : null;
                         const age = dob ? new Date().getFullYear() - dob.getFullYear() : '';
                         return (
                         <tr key={i}>
                             <Td>{i < ticData.householdMembers.length ? i + 1 : ''}</Td>
                             <Td>{member ? `${member.lastName}, ${member.firstName}`: ''}</Td>
                             <Td>{member?.relationship}</Td>
                             <Td>{member?.dob}</Td>
                             <Td>{age}</Td>
                             <Td>{member?.studentStatus}</Td>
                             <Td>{member?.ssnLastFour ? `***-**-${member.ssnLastFour}` : ''}</Td>
                         </tr>
                     )})}
                 </tbody>
             </table>

              <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART III: GROSS ANNUAL INCOME (USE ANNUAL AMOUNTS)</div>
              <table className="w-full border-collapse border border-black text-xs">
                  <thead><tr><Th>#</Th><Th>(A) Employment/<br/>Wages</Th><Th>(B) Soc.<br/>Security/<br/>Pensions</Th><Th>(C) Public<br/>Assistance</Th><Th>(D) Other</Th><Th>(E) Total</Th></tr></thead>
                  <tbody>
                      {ticData.incomes.slice(0, 8).map((income, i) => {
                          const total = (income.employmentWages || 0) + (income.socSecurityPensions || 0) + (income.publicAssistance || 0) + (income.otherIncome || 0);
                          return (
                          <tr key={i}>
                              <Td>{i + 1}</Td>
                              <Td isAmount>{money(income.employmentWages)}</Td>
                              <Td isAmount>{money(income.socSecurityPensions)}</Td>
                              <Td isAmount>{money(income.publicAssistance)}</Td>
                              <Td isAmount>{money(income.otherIncome)}</Td>
                              <Td isAmount className="font-bold">{money(total)}</Td>
                          </tr>
                      )})}
                      <tr className="font-bold bg-gray-200"><Td colSpan={5} className="text-right" style={{ color: 'black' }}>TOTAL (E)</Td><Td isAmount>{money(totalE)}</Td></tr>
                  </tbody>
              </table>

              <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART IV: INCOME FROM ASSETS</div>
              <table className="w-full border-collapse border border-black text-xs">
                  <thead><tr><Th>#</Th><Th>(F) Type of Asset</Th><Th>(G)<br/>C/D</Th><Th>(H)<br/>N/R</Th><Th>(I) Cash Value of Asset</Th><Th>(J) A/I %</Th><Th>(K) Annual Income From Asset</Th></tr></thead>
                  <tbody>
                      {Array.from({ length: 6 }).map((_, i) => {
                          const asset = ticData.assets[i];
                          const annualIncome = asset ? (asset.cashValue || 0) * (asset.ai || 0) : null;
                          return (
                              <tr key={i}>
                                  <Td>{asset ? ticData.householdMembers.findIndex(m => m.id === asset.memberId) + 1 : ''}</Td>
                                  <Td>{asset?.type}</Td>
                                  <Td>{asset?.cd}</Td>
                                  <Td>{asset?.nr}</Td>
                                  <Td isAmount>{money(asset?.cashValue)}</Td>
                                  <Td>{asset?.ai ? `${(asset.ai * 100).toFixed(2)}%` : ''}</Td>
                                  <Td isAmount>{money(annualIncome)}</Td>
                              </tr>
                          )
                      })}
                      <tr className="font-bold bg-gray-200"><Td colSpan={6} className="text-right" style={{ color: 'black' }}>TOTAL (M)</Td><Td isAmount>{money(totalM)}</Td></tr>
                  </tbody>
              </table>
              <div className="grid grid-cols-4 border-b border-l border-r border-black text-xs"><InputBox label="(L) Total Non-Necessary Personal Property" value={money(ticData.totalNonNecessaryPersonalProperty)} /><InputBox label="(N) Net Family Assets" value={money(netFamilyAssetsN)} /><InputBox label="(O) Imputed Income from Assets" value={money(imputedIncomeO)} /><InputBox label="(P) Total Income from Assets" value={money(totalP)} /></div>

              <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART V: SUMMARY OF INCOME AND ASSETS</div>
              <div className="grid grid-cols-2 border border-black text-xs"><InputBox label="(E) Total Gross Annual Income" value={money(totalE)} /><InputBox label="(P) Total Income from Assets" value={money(totalP)} /></div>
              <div className="grid grid-cols-1 border-b border-l border-r border-black text-xs"><InputBox label="(Q) TOTAL ANNUAL HOUSEHOLD INCOME (E + P)" value={money(totalE + totalP)} className="text-center font-extrabold" /></div>

              <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART VI: HOUSEHOLD CERTIFICATION & SIGNATURES</div>
              <div className="border border-black p-2 text-xs text-black mt-1">
                  <p className="mb-4 text-justify" style={{fontSize: '8px'}}>
                      The information on this form will be used to determine maximum income eligibility. I/we have provided for each person(s) set forth in Part II acceptable verification of current anticipated annual income. I/we agree to notify the landlord immediately upon any changes in household composition or income. Under penalties of perjury, I/we certify that the information presented in this certification is true and accurate to the best of my/our knowledge and belief. The undersigned further understand(s) that providing false representations herein constitutes an act of fraud. False, misleading or incomplete information may result in the termination of a lease agreement.
                  </p>
                  
                  <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-8">
                          <div>
                              <div className="border-b border-black h-6"></div>
                              <div className="text-xs">Signature of Owner/Representative</div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="border-b border-black h-6 text-blue-900 font-bold relative top-1 text-right px-2" style={{ color: '#00008B' }}>{ticData.ownerSignatureDate}</div>
                                    <div className="text-xs">Date</div>
                                </div>
                          </div>
                      </div>

                      {ticData.householdMembers.map((member, idx) => {
                          const dob = member.dob ? new Date(member.dob) : new Date();
                          const age = (new Date().getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
                          if (age < 18) return null;

                          return (
                              <div key={idx} className="grid grid-cols-2 gap-8">
                                  <div>
                                      <div className="border-b border-black h-6"></div>
                                      <div className="text-xs">Signature of {member.firstName} {member.lastName}</div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                      <div>
                                          <div className="border-b border-black h-6"></div>
                                          <div className="text-xs">Date</div>
                                      </div>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              </div>
          </Page>
          
          {ticData.incomeWorksheets?.map((ws, index) => (
             <div key={index} className="mt-8">
                <WorksheetPage worksheet={ws} isFinal={!!doc?.fileId} status={doc?.status} />
             </div>
          ))}
        </div>
        <footer className="p-4 bg-gray-50 border-t flex justify-between items-center flex-shrink-0">
          <div className="flex gap-2">
            {doc?.status !== 'Approved' && onEdit && <button onClick={() => onEdit(doc || ticData)} className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Edit</button>}
          </div>
          <div className="flex gap-2">
            {doc?.status === 'Approved' ? (
                <>
                    {onEdit && (
                        <button 
                            onClick={() => onEdit(doc || ticData)} 
                            className="py-2 px-6 bg-yellow-500 text-white font-bold rounded-lg hover:bg-yellow-600 shadow-md"
                        >
                            Edit TIC
                        </button>
                    )}
                    {onFileCreated && <button onClick={handleFileCreation} className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save as PDF</button>}
                    {onStartSubsidySync && (
                        <button 
                            onClick={() => onStartSubsidySync(ticData)} 
                            className="py-2 px-6 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-md flex items-center gap-2"
                            title="A streamlined onboarding assistant for landlords and managers to ensure housing subsidy program compliance, generate welcome packets, and validate Tenant Income Certifications (TIC) using AI."
                        >
                            <span>🚀</span> Proceed to Subsidy Sync
                        </button>
                    )}
                </>
            ) : (
                 isSupervisorReview && doc ? (
                  <>
                      <button onClick={() => setShowSupervisorModal('Correction')} className="py-2 px-4 bg-yellow-500 text-black font-semibold rounded-lg hover:bg-yellow-600">Request Correction</button>
                      <button onClick={() => setShowSupervisorModal('Denied')} className="py-2 px-4 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700">Deny</button>
                      <button onClick={() => setShowSupervisorModal('Approved')} className="py-2 px-4 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700">Approve</button>
                  </>
                ) : (
                    <>
                        {onFileCreated && <button onClick={handleFileCreation} className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save as PDF</button>}
                    </>
                )
            )}
          </div>
        </footer>
        {showSupervisorModal && <SupervisorReviewModal action={showSupervisorModal} onClose={() => setShowSupervisorModal(null)} onSubmit={handleSupervisorSubmit} />}
    </div>
  )
};

export default PrintableTic;
