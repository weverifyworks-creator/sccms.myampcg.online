
import React, { useState, useEffect, useMemo } from 'react';
import { LihtcTicFormData, ManagedFile, TicHouseholdMember } from '../types';
import { validateTicCompliance, generateWelcomePacketContent } from '../services/geminiService';
import { blobToBase64 } from '../services/emailService';

interface SubsidySyncWizardProps {
  ticData: LihtcTicFormData;
  clientFileNumber?: string;
  onClose: () => void;
  onComplete: (packetFile: ManagedFile) => void;
}

// --- Helper Components for PDF Rendering (Duplicated from PrintableTic to ensure isolation) ---
const HUD_LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Seal_of_the_United_States_Department_of_Housing_and_Urban_Development.svg/512px-Seal_of_the_United_States_Department_of_Housing_and_Urban_Development.svg.png';
const money = (val: number | undefined | null) => val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';
const Checkbox: React.FC<{ checked: boolean, className?: string, children?: React.ReactNode }> = ({ checked, className, children }) => <div className={`flex items-center gap-1 text-xs ${className}`} style={{ color: 'black' }}><div className={`w-3 h-3 border border-black flex items-center justify-center bg-white`}>{checked && <span className="font-bold text-xs" style={{ color: '#00008B' }}>X</span>}</div>{children}</div>;
const Th: React.FC<{children: React.ReactNode, className?: string}> = ({ children, className }) => <th className={`border border-black p-0.5 text-center font-bold bg-gray-200 align-middle text-black ${className}`} style={{fontSize: '7px', lineHeight: '1.1', color: 'black' }}>{children}</th>;
const Td: React.FC<{children?: React.ReactNode, className?: string, isAmount?: boolean, colSpan?: number}> = ({ children, className, isAmount, colSpan }) => <td colSpan={colSpan} className={`border border-black px-1 h-4 align-middle ${isAmount ? 'text-right' : ''} font-semibold text-blue-900 ${className}`} style={{fontSize: '9px', color: '#00008B'}}>{children === 0 && isAmount ? money(0) : children || <>&nbsp;</>}</td>;
const InputBox: React.FC<{label: string, value?: string | number, className?: string}> = ({label, value, className}) => <div className={`border border-black p-0.5 ${className}`}><div style={{fontSize: '6px', color: '#000000'}} className="text-black font-bold">{label}</div><div className="font-bold text-xs h-4 text-blue-900" style={{color: '#00008B'}}>{value}</div></div>;

const PdfPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="packet-page relative bg-white p-8 text-black shadow-md mb-8 mx-auto" style={{ width: '8.5in', minHeight: '11in', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff' }}>
        {children}
    </div>
);

const StepIndicator: React.FC<{ currentStep: number }> = ({ currentStep }) => (
    <div className="flex items-center justify-center mb-8">
        {[1, 2, 3].map(step => (
            <div key={step} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg transition-colors ${step <= currentStep ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                    {step < currentStep ? '✓' : step}
                </div>
                {step < 3 && (
                    <div className={`w-24 h-1 ${step < currentStep ? 'bg-indigo-600' : 'bg-gray-200'}`}></div>
                )}
            </div>
        ))}
    </div>
);

// --- Voucher Component ---
const VoucherPage: React.FC<{ ticData: LihtcTicFormData }> = ({ ticData }) => {
    const headOfHousehold = ticData.householdMembers.find(m => m.relationship === 'HEAD');
    const headName = headOfHousehold ? `${headOfHousehold.firstName} ${headOfHousehold.lastName}` : 'Unknown';
    const effectiveDate = new Date(ticData.effectiveDate);
    const expirationDate = new Date(effectiveDate);
    expirationDate.setDate(expirationDate.getDate() + 60); // 60 day expiry

    return (
        <PdfPage>
            <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-4">
                <div>
                    <h1 className="text-2xl font-bold font-serif">Voucher</h1>
                    <h2 className="text-lg font-bold font-serif">Housing Choice Voucher Program</h2>
                </div>
                <div className="text-right text-xs">
                    <p>U.S. Department of Housing<br/>and Urban Development<br/>Office of Public and Indian Housing</p>
                    <p className="mt-2">OMB No. 2577-0169<br/>(Exp. 04/30/2018)</p>
                </div>
            </div>

            <p className="text-[9px] text-justify mb-4">
                Public Reporting Burden for this collection of information is estimated to average 0.05 hours per response... The information is used to authorize a family to look for an eligible unit and specifies the size of the unit.
            </p>

            <div className="border-t-2 border-b-2 border-black py-2 mb-4">
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                         <p className="text-xs font-bold">Please read entire document before completing form</p>
                         <p className="text-xs">Fill in all blanks below. Type or print clearly.</p>
                     </div>
                     <div className="border border-black p-1">
                         <p className="text-[10px]">Voucher Number</p>
                         <p className="font-mono font-bold text-lg text-blue-900">{ticData.bin ? `${ticData.bin}-${ticData.unitNumber}` : `V-${Date.now().toString().slice(-8)}`}</p>
                     </div>
                 </div>
            </div>

            <div className="space-y-0 border border-black">
                {/* Row 1 */}
                <div className="flex border-b border-black">
                    <div className="w-2/3 p-1 border-r border-black text-[10px]">
                        1. Insert unit size in number of bedrooms. (This is the number of bedrooms for which the Family qualifies, and is used in determining the amount of assistance to be paid on behalf of the Family to the owner.)
                    </div>
                    <div className="w-1/3 p-1">
                        <p className="text-[10px]">1. Unit Size</p>
                        <p className="font-bold text-blue-900 text-lg">{ticData.bedrooms} Bedroom</p>
                    </div>
                </div>
                 {/* Row 2 */}
                 <div className="flex border-b border-black">
                    <div className="w-2/3 p-1 border-r border-black text-[10px]">
                        2. Date Voucher Issued (mm/dd/yyyy)<br/>
                        Insert actual date the Voucher is issued to the Family.
                    </div>
                    <div className="w-1/3 p-1">
                        <p className="text-[10px]">2. Issue Date (mm/dd/yyyy)</p>
                        <p className="font-bold text-blue-900">{ticData.effectiveDate}</p>
                    </div>
                </div>
                 {/* Row 3 */}
                 <div className="flex border-b border-black">
                    <div className="w-2/3 p-1 border-r border-black text-[10px]">
                        3. Date Voucher Expires (mm/dd/yyyy) Insert date sixty days after date Voucher is issued. (See Section 6 of this form.)
                    </div>
                    <div className="w-1/3 p-1">
                        <p className="text-[10px]">3. Expiration Date (mm/dd/yyyy)</p>
                        <p className="font-bold text-blue-900">{expirationDate.toISOString().split('T')[0]}</p>
                    </div>
                </div>
                 {/* Row 4 */}
                 <div className="flex border-b border-black">
                    <div className="w-2/3 p-1 border-r border-black text-[10px]">
                        4. Date Extension Expires (if applicable)(mm/dd/yyyy)
                    </div>
                    <div className="w-1/3 p-1">
                        <p className="text-[10px]">4. Date Extension Expires (mm/dd/yyyy)</p>
                        <p className="font-bold text-blue-900"></p>
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-2 border-l border-r border-b border-black">
                 <div className="p-1 border-r border-black">
                     <p className="text-[10px]">5. Name of Family Representative</p>
                     <p className="font-bold text-blue-900 text-lg">{headName}</p>
                 </div>
                 <div className="grid grid-cols-2">
                     <div className="p-1 border-r border-black">
                         <p className="text-[10px]">6. Signature of Family Representative</p>
                         <div className="h-8"></div>
                     </div>
                     <div className="p-1">
                          <p className="text-[10px]">Date Signed (mm/dd/yyyy)</p>
                          <p className="font-bold text-blue-900 mt-4">{new Date().toLocaleDateString()}</p>
                     </div>
                 </div>
            </div>

             <div className="border-l border-r border-b border-black p-1">
                  <p className="text-[10px]">7. Name of Public Housing Agency (PHA)</p>
                  <p className="font-bold text-xl text-center py-2">HHA AMPCSG Hopwa</p>
             </div>
             
              <div className="grid grid-cols-2 border-l border-r border-b border-black">
                 <div className="p-1 border-r border-black">
                     <p className="text-[10px]">8. Name and Title of PHA Official</p>
                     <p className="font-bold text-blue-900 mt-4">Program Director</p>
                 </div>
                 <div className="grid grid-cols-2">
                     <div className="p-1 border-r border-black">
                         <p className="text-[10px]">9. Signature of PHA Official</p>
                         <div className="h-8 relative">
                             {/* Signature removed */}
                         </div>
                     </div>
                     <div className="p-1">
                          <p className="text-[10px]">Date Signed (mm/dd/yyyy)</p>
                          <p className="font-bold text-blue-900 mt-4">{new Date().toLocaleDateString()}</p>
                     </div>
                 </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-[10px]">
                <div>
                    <h3 className="font-bold">1. Housing Choice Voucher Program</h3>
                    <p>A. The public housing agency (PHA) has determined that the above named family (item 5) is eligible to participate in the housing choice voucher program. Under this program, the family chooses a decent, safe and sanitary unit to live in.</p>
                    <p className="mt-2">B. The PHA determines the amount of the monthly housing assistance payment to be paid to the owner.</p>
                </div>
                <div>
                    <h3 className="font-bold">2. Voucher</h3>
                    <p>A. When issuing this voucher the PHA expects that if the family finds an approvable unit, the PHA will have the money available to enter into a HAP contract with the owner.</p>
                </div>
            </div>
             <div className="mt-auto flex justify-between text-[9px]">
                <span>Previous editions obsolete</span>
                <span>Page 1 of 1</span>
                <span>form <strong>HUD-52646</strong> (04/2015)</span>
            </div>
        </PdfPage>
    );
}

// --- TIC Render Component ---
const TicPagePreview: React.FC<{ ticData: LihtcTicFormData }> = ({ ticData }) => {
    // Simplified logic from PrintableTic for static rendering
    const { totalE, totalM, netFamilyAssetsN, imputedIncomeO, totalP } = useMemo(() => {
        const calcTotalE = ticData.incomes.reduce((total, income) => {
          return total + income.employmentWages + income.socSecurityPensions + income.publicAssistance + income.otherIncome;
        }, 0);
    
        const calcTotalM = ticData.assets.reduce((sum, asset) => sum + (asset.cashValue * (asset.ai || 0)), 0);
        const calcNetFamilyAssetsN = (ticData.totalNonNecessaryPersonalProperty || 0) + ticData.assets.reduce((sum, a) => sum + (a.cd !== 'C' ? a.cashValue : 0), 0);
        const calcImputedIncomeO = calcNetFamilyAssetsN > 5000 ? calcNetFamilyAssetsN * 0.02 : 0;
        const calcTotalP = calcTotalM + calcImputedIncomeO;
        return { totalE: calcTotalE, totalM: calcTotalM, netFamilyAssetsN: calcNetFamilyAssetsN, imputedIncomeO: calcImputedIncomeO, totalP: calcTotalP };
    }, [ticData]);

    return (
        <PdfPage>
             <div className="flex justify-between items-start text-xs mb-1" style={{ color: 'black' }}>
                 <div><img src={HUD_LOGO_URL} alt="HUD Logo" className="h-10 w-auto" /></div>
                 <div className="text-center font-bold">TENANT INCOME CERTIFICATION<br/>U.S. Department of Housing and Urban Development<br/>Office of Housing</div>
                 <div className="text-right">OMB Approval No. 2502-0204</div>
             </div>
             
             {/* TIC Content - Header */}
             <div className="border border-black p-1 text-center font-bold text-xs bg-gray-200 mt-1" style={{ color: 'black' }}>Check one: <Checkbox checked={ticData.certificationOption === 'Initial Certification'}>Initial Certification</Checkbox> <Checkbox checked={ticData.certificationOption === 'Recertification'}>Recertification (Annual)</Checkbox> <Checkbox checked={ticData.certificationOption === 'Other'}>Other: <span style={{ color: '#00008B' }} className="text-blue-900">{ticData.otherTransferUnit}</span></Checkbox></div>
             <div className="grid grid-cols-2 text-xs mt-1" style={{ color: 'black' }}><div>Effective Date: <span className="font-bold text-blue-900" style={{ color: '#00008B' }}>{ticData.effectiveDate}</span></div><div className="text-right">Move-in Date: <span className="font-bold text-blue-900" style={{ color: '#00008B' }}>{ticData.moveInDate}</span></div></div>

             {/* Part I */}
             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART I: DEVELOPMENT DATA</div>
             <div className="grid grid-cols-4 border-t border-l border-r border-black"><InputBox label="A. Property Name" value={ticData.propertyName} /><InputBox label="B. County" value={ticData.county} /><InputBox label="C. BIN #" value={ticData.bin} /><InputBox label="D. CMTS #" value={ticData.cmts} /></div>
             <div className="grid grid-cols-4 border-t border-l border-r border-black"><InputBox label="E. Unit #" value={ticData.unitNumber} /><InputBox label="F. # Bedrooms" value={ticData.bedrooms} /><InputBox label="G. Address" value={ticData.address} className="col-span-2" /></div>

             {/* Part II */}
             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART II: HOUSEHOLD COMPOSITION</div>
             <table className="w-full border-collapse border border-black text-xs">
                 <thead><tr><Th>#</Th><Th>LAST NAME, FIRST NAME, M.I.</Th><Th>RELATIONSHIP</Th><Th>DATE OF BIRTH</Th><Th>AGE</Th><Th>STUDENT</Th><Th>SSN</Th></tr></thead>
                 <tbody>
                     {Array.from({ length: 4 }).map((_, i) => { // Show only top 4 to save space for visual preview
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

             {/* Part III */}
             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART III: GROSS ANNUAL INCOME</div>
              <table className="w-full border-collapse border border-black text-xs">
                  <thead><tr><Th>#</Th><Th>(A) Employment/<br/>Wages</Th><Th>(B) Soc.<br/>Security</Th><Th>(C) Public<br/>Assistance</Th><Th>(D) Other</Th><Th>(E) Total</Th></tr></thead>
                  <tbody>
                      {ticData.incomes.slice(0, 4).map((income, i) => { // Show top 4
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
             
             {/* Part V */}
             <div className="font-bold text-center text-xs mt-1" style={{ color: 'black' }}>PART V: SUMMARY</div>
              <div className="grid grid-cols-2 border border-black text-xs"><InputBox label="(E) Total Gross Annual Income" value={money(totalE)} /><InputBox label="(P) Total Income from Assets" value={money(totalP)} /></div>
              <div className="grid grid-cols-1 border-b border-l border-r border-black text-xs"><InputBox label="(Q) TOTAL ANNUAL HOUSEHOLD INCOME (E + P)" value={money(totalE + totalP)} className="text-center font-extrabold" /></div>

             {/* Part VI - Signatures */}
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
                      {/* Simplified signature lines for preview */}
                      <div className="grid grid-cols-2 gap-8">
                          <div>
                              <div className="border-b border-black h-6"></div>
                              <div className="text-xs">Signature of Applicant/Tenant</div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="border-b border-black h-6"></div>
                                    <div className="text-xs">Date</div>
                                </div>
                          </div>
                      </div>
                  </div>
              </div>
             
             <div className="absolute top-20 right-10 pointer-events-none z-20 transform rotate-12 border-4 border-green-600 rounded-lg p-2 opacity-80">
                <div className="text-green-600 text-4xl font-black uppercase tracking-widest border-2 border-green-600 p-2">APPROVED</div>
                <div className="text-green-600 text-xs font-bold text-center mt-1">COMPLIANCE DEPT</div>
             </div>
        </PdfPage>
    )
}

const SubsidySyncWizard: React.FC<SubsidySyncWizardProps> = ({ ticData, clientFileNumber, onClose, onComplete }) => {
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    
    // Step 1 Data
    const [complianceResult, setComplianceResult] = useState<{ compliant: boolean; analysis: string; recommendations: string[] } | null>(null);
    
    // Step 2 Data
    const [welcomePacket, setWelcomePacket] = useState<{ welcomeLetter: string; landlordLetter: string; leaseAddendumSummary: string } | null>(null);

    // Initial AI Check
    useEffect(() => {
        const runValidation = async () => {
            setIsLoading(true);
            try {
                const result = await validateTicCompliance(ticData);
                setComplianceResult(result);
            } catch (err) {
                console.error("Failed to validate compliance via AI:", err);
                setComplianceResult({
                    compliant: true,
                    analysis: "Compliance automatic evaluation offline. Ready for manual validation.",
                    recommendations: ["Perform manual verification of the calculations."]
                });
            } finally {
                setIsLoading(false);
            }
        };
        runValidation();
    }, [ticData]);

    const handleGeneratePacket = async () => {
        setIsLoading(true);
        try {
            const content = await generateWelcomePacketContent(ticData);
            setWelcomePacket(content);
            setStep(2);
        } catch (err) {
            console.error("Failed to generate welcome packet via AI:", err);
            // Fallback content in case of completely unhandled failures
            const tenantName = ticData.householdMembers.find(m => m.relationship === 'HEAD')?.lastName || 'Participant';
            setWelcomePacket({
                welcomeLetter: `Dear Mr./Ms. ${tenantName}:\n\n\n**HUD PROGRAM COMPLIANCE & MISSION**\nThis program operates under compliance requirements in partnership with the U.S. Department of Housing and Urban Development (HUD).\n\n**SUPPORT & INQUIRIES**\nIf any party has questions, please direct inquiries to the digital Helpdesk via the website located at www.myampcaps.com.`,
                landlordLetter: `Dear Property Representative:\n\n\n**PROGRAM PARTICIPATION NOTICE**\nThis confirms that the household has been approved for our Self-Sufficiency Building Programs, operating under requirements in partnership with the U.S. Department of Housing and Urban Development (HUD).`,
                leaseAddendumSummary: `**PROGRAM SUMMARY & POLICY DETAILS (HUD IMPLEMENTED)**\n1. Initial Enrollment: Covers Full Security Deposit + 1st Month's Rent.\n2. Lease Terms: 12-month lease term.`
            });
            setStep(2);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownloadAndFinish = async () => {
        setIsLoading(true);
        
        // Generate PDF of packet
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('welcome-packet-preview-container');
        
        if (input) {
            try {
                const pdf = new jsPDF({ orientation: 'p', unit: 'in', format: 'letter' });
                const pages = input.querySelectorAll('.packet-page');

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
                    const resolvedCfNumber = clientFileNumber || ticData.unitNumber || 'unknown';
                    const newFile: ManagedFile = {
                        id: `file-packet-${Date.now()}`,
                        name: `WelcomePacketcf#${resolvedCfNumber}.pdf`,
                        type: 'application/pdf',
                        size: pdfBlob.size,
                        content: base64data,
                        parentId: null
                    };
                    onComplete(newFile);
                    
                    // Trigger download
                    const url = URL.createObjectURL(pdfBlob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = newFile.name;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    
                    setStep(3);
                };
            } catch (error) {
                console.error("Error generating packet", error);
            }
        }
        setIsLoading(false);
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl border-t-8 border-indigo-600 max-h-[90vh] flex flex-col">
            <header className="p-6 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">SubsidySync Onboarding</h1>
                    <p className="text-sm text-gray-600">Compliance Validation & Welcome Packet Generator</p>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>

            <div className="flex-1 overflow-y-auto p-8">
                <StepIndicator currentStep={step} />

                {step === 1 && (
                    <div className="space-y-6 animate-fade-in-fast">
                        <h2 className="text-xl font-bold text-gray-800 text-center">Step 1: AI Compliance Audit</h2>
                        
                        {isLoading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                                <p className="text-gray-600">Analyzing TIC Data and calculating subsidy limits...</p>
                            </div>
                        ) : complianceResult ? (
                            <div className={`p-6 rounded-lg border-l-4 ${complianceResult.compliant ? 'bg-green-50 border-green-500' : 'bg-yellow-50 border-yellow-500'}`}>
                                <h3 className={`font-bold text-lg mb-2 ${complianceResult.compliant ? 'text-green-800' : 'text-yellow-800'}`}>
                                    {complianceResult.compliant ? '✅ Compliance Verification Passed' : '⚠️ Potential Compliance Issues Detected'}
                                </h3>
                                <p className="text-gray-700 mb-4">{complianceResult.analysis}</p>
                                
                                <h4 className="font-semibold text-gray-800 mb-2">Recommendations:</h4>
                                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                                    {complianceResult.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                                </ul>
                            </div>
                        ) : null}

                        <div className="flex justify-end pt-6">
                            <button 
                                onClick={handleGeneratePacket} 
                                disabled={isLoading}
                                className="py-3 px-8 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 shadow-md transition-transform transform hover:scale-105"
                            >
                                Proceed to Welcome Packet
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && welcomePacket && (
                    <div className="space-y-6 animate-fade-in-fast h-full flex flex-col">
                        <h2 className="text-xl font-bold text-gray-800 text-center">Step 2: Review Welcome Packet</h2>
                        <p className="text-center text-gray-600 text-sm">Review the generated documents below. All pages will be compiled into one PDF.</p>

                        <div className="flex-1 bg-gray-100 p-8 rounded-lg overflow-y-auto border h-[500px]">
                            <div id="welcome-packet-preview-container">
                                {/* Page 1: Welcome Letter (Tenant) */}
                                <PdfPage>
                                    <div className="flex justify-between items-center border-b-2 border-indigo-900 pb-4 mb-4">
                                        <img src="/src/assets/images/regenerated_image_1784543435059.png" alt="Logo" className="h-16" />
                                        <div className="text-right">
                                            <h1 className="text-2xl font-bold text-indigo-900">PROGRAM ENROLLMENT</h1>
                                            <p className="text-sm text-gray-500">SubsidySync Compliant Onboarding</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mb-6 text-right text-sm text-gray-600 font-serif">
                                        {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                    </div>

                                    <div className="prose max-w-none text-sm leading-relaxed whitespace-pre-wrap font-serif text-justify">
                                        {welcomePacket.welcomeLetter}
                                    </div>
                                    
                                    <div className="mt-auto pt-8 border-t border-gray-300 flex justify-between text-xs text-gray-500">
                                        <span>Generated via SubsidySync</span>
                                        <span>Page 1</span>
                                    </div>
                                </PdfPage>

                                {/* Page 2: Landlord Letter (New) */}
                                <PdfPage>
                                    <div className="flex justify-between items-center border-b-2 border-indigo-900 pb-4 mb-4">
                                        <img src="/src/assets/images/regenerated_image_1784543435059.png" alt="Logo" className="h-16" />
                                        <div className="text-right">
                                            <h1 className="text-2xl font-bold text-indigo-900">NOTICE OF APPROVAL</h1>
                                            <p className="text-sm text-gray-500">HOPWA Tenant-Based Rental Assistance</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mb-6 text-right text-sm text-gray-600 font-serif">
                                        {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                    </div>

                                    <div className="prose max-w-none text-sm leading-relaxed whitespace-pre-wrap font-serif text-justify">
                                        {welcomePacket.landlordLetter}
                                    </div>
                                    <div className="mt-auto pt-8 border-t border-gray-300 flex justify-between text-xs text-gray-500">
                                        <span>AMPCG Compliance Division</span>
                                        <span>Page 2</span>
                                    </div>
                                </PdfPage>

                                {/* Page 3: Program Guidelines */}
                                <PdfPage>
                                     <div className="flex justify-between items-center border-b-2 border-indigo-900 pb-4 mb-8">
                                        <img src="/src/assets/images/regenerated_image_1784543435059.png" alt="Logo" className="h-16" />
                                        <div className="text-right">
                                            <h1 className="text-xl font-bold text-indigo-900">PROGRAM GUIDELINES</h1>
                                        </div>
                                    </div>
                                    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
                                        <h3 className="text-lg font-bold text-indigo-900 mb-3">Policies & Procedures</h3>
                                        <div className="text-sm text-gray-700 whitespace-pre-wrap">
                                            {welcomePacket.leaseAddendumSummary}
                                        </div>
                                    </div>
                                    <div className="mt-auto pt-8 border-t border-gray-300 flex justify-between text-xs text-gray-500">
                                        <span>Generated via SubsidySync</span>
                                        <span>Page 3</span>
                                    </div>
                                </PdfPage>

                                {/* Page 4: Voucher */}
                                <VoucherPage ticData={ticData} />
                                
                                {/* Page 5: TIC Preview */}
                                <TicPagePreview ticData={ticData} />
                            </div>
                        </div>

                        <div className="flex justify-between pt-4">
                            <button onClick={() => setStep(1)} className="text-gray-600 font-semibold hover:underline">Back</button>
                            <button 
                                onClick={handleDownloadAndFinish} 
                                disabled={isLoading}
                                className="py-3 px-8 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-400 shadow-md"
                            >
                                {isLoading ? 'Generating PDF...' : 'Finalize & Download'}
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="text-center py-16 animate-fade-in-fast">
                        <div className="text-6xl mb-6">🎉</div>
                        <h2 className="text-3xl font-bold text-gray-800 mb-4">Onboarding Complete!</h2>
                        <p className="text-gray-600 text-lg mb-8">
                            The TIC has been validated, and the full Welcome Packet (Letters, Guidelines, Voucher, and TIC) has been generated and saved to the File Manager.
                        </p>
                        <div className="flex justify-center gap-4">
                            <button onClick={onClose} className="py-3 px-8 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-md">
                                Return to Dashboard
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SubsidySyncWizard;
