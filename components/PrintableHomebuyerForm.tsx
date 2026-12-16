
import React from 'react';
import { HomebuyerFormData, ManagedFile, User } from '../types';
import { generateFormSignature, blobToBase64 } from '../services/emailService';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableHomebuyerFormProps {
    data: HomebuyerFormData;
    onClose: () => void;
    onSaveFile: (file: ManagedFile) => void;
    currentUser: User;
}

const money = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

const FormBox: React.FC<{ label: string, value: any, className?: string }> = ({ label, value, className }) => (
    <div className={`border border-black p-1.5 flex flex-col justify-start min-h-[40px] ${className}`}>
        <span className="text-[7px] font-bold text-black uppercase leading-none mb-1">{label}</span>
        <span className="font-bold text-xs text-black uppercase">{value || '--'}</span>
    </div>
);

const SectionHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="bg-gray-100 border border-black p-1 mb-2">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-black">{children}</h3>
    </div>
);

const PrintableHomebuyerForm: React.FC<PrintableHomebuyerFormProps> = ({ data, onClose, onSaveFile, currentUser }) => {
    
    const handleExecutePrint = async () => {
        try {
            const exported = await exportElementToPdf('printable-homebuyer-area', `HUD-Homebuyer-${data.idisId || 'SETUP'}.pdf`);
            if (!exported) {
                window.print();
            }
        } catch (e) {
            try { window.print(); } catch (err) { console.error("Print fail", err); }
        }
    };

    const generatePdf = async () => {
        const JsPDF = getJsPDFClass();
        const html2canvas = getHtml2Canvas();
        const input = document.getElementById('printable-homebuyer-area');
        if (!input) return;

        if (!JsPDF || !html2canvas) {
            await exportElementToPdf('printable-homebuyer-area', `HUD-Homebuyer-${data.idisId || 'SETUP'}`);
            return;
        }

        try {
            const canvas = await html2canvas(input, { 
                scale: 3, 
                useCORS: true, 
                backgroundColor: '#ffffff',
                logging: false
            });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new JsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' });
            pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
            
            const pdfBlob = pdf.output('blob');
            const b64 = await blobToBase64(pdfBlob);
            
            const file: ManagedFile = {
                id: `hud-hb-${Date.now()}`,
                name: `HUD-Homebuyer-${data.idisId || 'SETUP'}-${new Date().toISOString().split('T')[0]}.pdf`,
                type: 'application/pdf',
                size: pdfBlob.size,
                content: `data:application/pdf;base64,${b64}`,
                parentId: null
            };
            
            onSaveFile(file);
            pdf.save(`HUD-Homebuyer-${data.idisId || 'SETUP'}.pdf`);
            alert("Official HUD Record generated, saved, and downloaded successfully.");
            onClose();
        } catch (error) {
            console.error("PDF Fail", error);
            window.print();
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/95 z-[5000] flex flex-col items-center justify-start p-4 py-10 backdrop-blur-md overflow-y-auto">
            <div id="printable-homebuyer-area" className="bg-white p-12 shadow-2xl relative overflow-hidden flex flex-col shrink-0" style={{ width: '8.5in', height: '11in', fontFamily: 'serif', color: '#000' }}>
                 
                 {/* HUD FORM HEADER */}
                 <div className="flex justify-between items-start border-b-[3px] border-black pb-4 mb-6">
                    <div className="max-w-[70%]">
                        <p className="text-[10px] font-bold leading-tight">U.S. Department of Housing and Urban Development</p>
                        <p className="text-[10px] leading-tight">Office of Community Planning and Development</p>
                        <h1 className="text-2xl font-black tracking-tighter leading-tight mt-2 uppercase">Homebuyer Set Up and Completion Form</h1>
                        <p className="text-[11px] font-bold uppercase mt-1">HOME Program (For single and multi-address activities)</p>
                    </div>
                    <div className="text-right text-[8px] font-bold">
                        OMB Approval No. 2506-0171<br/>
                        Exp. 08/31/2026
                    </div>
                 </div>

                 {/* TOP SELECTORS */}
                 <div className="grid grid-cols-2 gap-px bg-black border border-black mb-6">
                    <div className="bg-white p-2">
                        <p className="text-[8px] font-black uppercase mb-2">Check the appropriate box:</p>
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                            <div className="flex items-center gap-2"><div className={`w-3 h-3 border border-black flex items-center justify-center`}>{data.submissionType === 'Original' && 'X'}</div> Original</div>
                            <div className="flex items-center gap-2"><div className={`w-3 h-3 border border-black flex items-center justify-center`}>{data.submissionType === 'Change' && 'X'}</div> Change Owner</div>
                            <div className="flex items-center gap-2"><div className={`w-3 h-3 border border-black flex items-center justify-center`}>{data.submissionType === 'Transfer' && 'X'}</div> Transfer</div>
                            <div className="flex items-center gap-2"><div className={`w-3 h-3 border border-black flex items-center justify-center`}>{data.submissionType === 'Revision' && 'X'}</div> Revision</div>
                        </div>
                    </div>
                    <FormBox label="Name and Phone Number of Person Completing Form" value={data.completerInfo} className="border-none" />
                 </div>

                 <div className="space-y-4 flex-grow">
                    <section>
                        <SectionHeader>Set Up Activity: A. General Information</SectionHeader>
                        <div className="grid grid-cols-4 gap-px bg-black border border-black">
                            <FormBox label="1. Name of Participant" value={data.participantName} className="bg-white col-span-2 border-none" />
                            <FormBox label="2. IDIS Activity ID" value={data.idisId} className="bg-white border-none border-l border-black" />
                            <FormBox label="3. Activity Name" value={data.activityName} className="bg-white border-none border-l border-black" />
                        </div>
                    </section>

                    <section>
                        <SectionHeader>B. CHDO Questions (Only if applicable)</SectionHeader>
                        <div className="grid grid-cols-2 gap-px bg-black border border-black">
                            <FormBox label="1. Funding limited to CHDO Operating (CO) or Capacity (CC)?" value={data.chdo.limitedFunding} className="bg-white border-none" />
                            <FormBox label="2. Will activity be funded with CR? (If yes, enter code)" value={`${data.chdo.fundedWithCr} - ${data.chdo.chdoActingAs}`} className="bg-white border-none border-l border-black" />
                        </div>
                    </section>

                    <section>
                        <SectionHeader>E. Activity Information</SectionHeader>
                        <div className="grid grid-cols-3 gap-px bg-black border border-black">
                            <FormBox label="1. Activity Type Code" value={data.activityInfo.typeCode} className="bg-white border-none" />
                            <FormBox label="2. Homebuyer Name (Optional)" value={data.activityInfo.homebuyerName} className="bg-white col-span-2 border-none border-l border-black" />
                            <FormBox label="3. Street" value={data.activityInfo.street} className="bg-white col-span-2 border-none border-t border-black" />
                            <FormBox label="4. City" value={data.activityInfo.city} className="bg-white border-none border-l border-t border-black" />
                            <FormBox label="5. State" value={data.activityInfo.state} className="bg-white border-none border-t border-black" />
                            <FormBox label="6. Zip Code" value={data.activityInfo.zip} className="bg-white border-none border-l border-t border-black" />
                            <FormBox label="7. County Code" value={data.activityInfo.countyCode} className="bg-white border-none border-l border-t border-black" />
                        </div>
                    </section>

                    <section>
                        <SectionHeader>J. Costs: Recalculated Ledger</SectionHeader>
                        <table className="w-full border-collapse border border-black text-[9px]">
                            <thead>
                                <tr className="bg-gray-100 font-bold uppercase">
                                    <th className="p-1.5 border border-black text-left">Funding Category</th>
                                    <th className="p-1.5 border border-black text-right">Property Costs</th>
                                    <th className="p-1.5 border border-black text-right">Downpayment Assist.</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="p-1.5 border border-black font-bold">Amortized Loan</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.propertyCosts.amortizedLoan)}</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.downpaymentAssistance.amortizedLoan)}</td>
                                </tr>
                                <tr>
                                    <td className="p-1.5 border border-black font-bold">Grant Allocation</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.propertyCosts.grant)}</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.downpaymentAssistance.grant)}</td>
                                </tr>
                                <tr>
                                    <td className="p-1.5 border border-black font-bold">Deferred Loan (DPL)</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.propertyCosts.deferredLoan)}</td>
                                    <td className="p-1.5 border border-black text-right">{money(data.financials.downpaymentAssistance.deferredLoan)}</td>
                                </tr>
                                <tr className="bg-gray-50 font-black">
                                    <td className="p-1.5 border border-black uppercase">Category Totals</td>
                                    <td className="p-1.5 border border-black text-right text-indigo-900">{money(data.financials.propertyCosts.amortizedLoan + data.financials.propertyCosts.grant + data.financials.propertyCosts.deferredLoan + data.financials.propertyCosts.other)}</td>
                                    <td className="p-1.5 border border-black text-right text-indigo-900">{money(data.financials.downpaymentAssistance.amortizedLoan + data.financials.downpaymentAssistance.grant + data.financials.downpaymentAssistance.deferredLoan + data.financials.downpaymentAssistance.other)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </section>

                    <section>
                        <SectionHeader>K. Household Characteristics Matrix</SectionHeader>
                        <table className="w-full border-collapse border border-black text-[7px]">
                            <thead>
                                <tr className="bg-gray-100 font-bold uppercase">
                                    <th className="p-1 border border-black text-center">Unit</th>
                                    <th className="p-1 border border-black text-center">BRs</th>
                                    <th className="p-1 border border-black text-center">Occ</th>
                                    <th className="p-1 border border-black text-center">% Med</th>
                                    <th className="p-1 border border-black text-center">Hisp</th>
                                    <th className="p-1 border border-black text-center">Race</th>
                                    <th className="p-1 border border-black text-center">Size</th>
                                    <th className="p-1 border border-black text-center">Type</th>
                                    <th className="p-1 border border-black text-center">Assistance</th>
                                    <th className="p-1 border border-black text-right">Rent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.householdCharacteristics.map((m, i) => (
                                    <tr key={i}>
                                        <td className="p-1 border border-black text-center font-bold">{m.unitNum}</td>
                                        <td className="p-1 border border-black text-center">{m.numBdrms}</td>
                                        <td className="p-1 border border-black text-center">{m.occupantCode}</td>
                                        <td className="p-1 border border-black text-center">{m.percentMedCode}</td>
                                        <td className="p-1 border border-black text-center">{m.hispanic ? 'Y' : 'N'}</td>
                                        <td className="p-1 border border-black text-center">{m.raceCode}</td>
                                        <td className="p-1 border border-black text-center">{m.size}</td>
                                        <td className="p-1 border border-black text-center">{m.typeCode}</td>
                                        <td className="p-1 border border-black text-center">{m.assistanceCode}</td>
                                        <td className="p-1 border border-black text-right font-bold">{m.totalMonthlyRent}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                 </div>

                 {/* FOOTER & SIGNATURE */}
                 <div className="mt-8 pt-6 border-t-[2px] border-black">
                    <div className="grid grid-cols-2 gap-12 mb-6">
                        <div className="space-y-4">
                            <div className="border-b border-black h-8"></div>
                            <p className="text-[8px] font-bold uppercase tracking-widest">Authorized Submitter Signature</p>
                        </div>
                        <div className="space-y-4">
                            <div className="border-b border-black h-8"></div>
                            <p className="text-[8px] font-bold uppercase tracking-widest">Date of Authentication</p>
                        </div>
                    </div>
                    <div dangerouslySetInnerHTML={{ __html: generateFormSignature(currentUser) }} />
                    <p className="text-[6px] text-center mt-6 text-gray-500 uppercase tracking-[0.5em] font-bold">Official HOME Program Regulatory Dispatch • Internal Use Only • v11.46</p>
                 </div>

                 {/* OFFICIAL WATERMARK */}
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.05]">
                    <div className="text-[180px] font-black text-black border-[20px] border-black p-20 rounded-full">AUDITED</div>
                 </div>
            </div>

            <div className="mt-8 flex gap-4 print-hide flex-wrap">
                <button onClick={onClose} className="py-4 px-8 bg-white text-slate-800 font-black rounded-sm border border-slate-300 uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all">Dismiss</button>
                <button onClick={handleExecutePrint} className="py-4 px-8 bg-indigo-700 text-white font-black rounded-sm shadow-xl hover:bg-indigo-800 transition-all uppercase tracking-widest text-[11px] flex items-center gap-2">
                    <span>🖨️</span> Execute Print / Save PDF
                </button>
                <button onClick={generatePdf} className="py-4 px-10 bg-slate-900 text-white font-black rounded-sm shadow-2xl hover:bg-black transition-all uppercase tracking-[0.2em] text-[11px] flex items-center gap-2">
                    <span>📥</span> Dispatch & Download PDF
                </button>
            </div>
        </div>
    );
};

export default PrintableHomebuyerForm;
