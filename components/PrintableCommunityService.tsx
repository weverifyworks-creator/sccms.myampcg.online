
import React, { useState } from 'react';
import { CommunityServiceFormData, ManagedFile, User } from '../types';
import { generateFormSignature, blobToBase64, wrapHtmlEmail } from '../services/emailService';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableCommunityServiceProps {
    data: CommunityServiceFormData;
    onClose: () => void;
    onSaveFile: (file: ManagedFile) => void;
    currentUser: User;
    onDirectEmailWithAttachment?: (blob: Blob, filename: string, subject: string, body: string, to: string) => Promise<void>;
}

const PrintableCommunityService: React.FC<PrintableCommunityServiceProps> = ({ data, onClose, onSaveFile, currentUser, onDirectEmailWithAttachment }) => {
    const [isGenerating, setIsGenerating] = useState(false);
    const [isEmailing, setIsEmailing] = useState(false);
    
    const generatePdfBlob = async (): Promise<Blob | null> => {
        const JsPDF = getJsPDFClass();
        const html2canvas = getHtml2Canvas();
        const input = document.getElementById('printable-community-letter-area');
        if (!input || !JsPDF || !html2canvas) return null;

        try {
            const canvas = await html2canvas(input, { 
                scale: 2, 
                useCORS: true, 
                backgroundColor: '#ffffff',
                logging: false,
                windowWidth: 816 // 8.5 inches * 96 DPI
            });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new JsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' });
            
            const imgWidth = 8.5;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
            return pdf.output('blob');
        } catch (error) {
            console.error("PDF Fail", error);
            return null;
        }
    };

    const handleExecutePrint = async () => {
        const filename = `CS-Letter-${(data.volunteerName || 'Volunteer').replace(/\s/g, '_')}-${new Date().toISOString().split('T')[0]}.pdf`;
        try {
            const exported = await exportElementToPdf('printable-community-letter-area', filename);
            if (!exported) {
                window.print();
            }
        } catch (e) {
            try { window.print(); } catch (err) { console.error("Print fail", err); }
        }
    };

    const handleSaveFile = async () => {
        setIsGenerating(true);
        const filename = `CS-Letter-${data.volunteerName.replace(/\s/g, '_')}-${new Date().toISOString().split('T')[0]}`;
        await exportElementToPdf('printable-community-letter-area', filename);
        
        const pdfBlob = await generatePdfBlob();
        if (pdfBlob) {
            const b64 = await blobToBase64(pdfBlob);
            const file: ManagedFile = {
                id: `cs-ltr-${Date.now()}`,
                name: `${filename}.pdf`,
                type: 'application/pdf',
                size: pdfBlob.size,
                content: `data:application/pdf;base64,${b64}`,
                parentId: null
            };
            onSaveFile(file);
            alert("Formal Letter archived and downloaded successfully.");
            onClose();
        }
        setIsGenerating(false);
    };

    const handleEmail = async () => {
        if (!onDirectEmailWithAttachment) return;
        setIsEmailing(true);
        const pdfBlob = await generatePdfBlob();
        if (pdfBlob) {
            const fileName = `Community-Service-Letter-${data.volunteerName.replace(/\s/g, '_')}.pdf`;
            const subject = `Verification of Community Service Completion: ${data.volunteerName}`;
            const body = `Dear Recipient,\n\nPlease find attached the formal verification of community service completion for ${data.volunteerName}.\n\nThis letter certifies that ${data.totalHours} hours were completed during the period of ${data.startDate} to ${data.endDate}.\n\nIf you require further verification, please contact our administrative office.\n\nBest regards,\n${currentUser.name}\nDirector of Operations\nAMPCG Compliance`;
            
            await onDirectEmailWithAttachment(pdfBlob, fileName, subject, body, data.volunteerEmail || '');
            onClose();
        }
        setIsEmailing(false);
    };

    const todayStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    return (
        <div className="fixed inset-0 bg-slate-900/95 z-[5000] flex flex-col items-center justify-start p-4 py-10 backdrop-blur-md overflow-y-auto">
            <div id="printable-community-letter-area" className="bg-white p-[1in] shadow-2xl relative overflow-hidden flex flex-col shrink-0" style={{ width: '8.5in', minHeight: '11in', fontFamily: 'serif', color: '#000', lineHeight: '1.6', backgroundColor: '#ffffff' }}>
                 
                 <div className="flex justify-between items-start border-b-[3px] border-black pb-8 mb-12">
                    <div className="max-w-[60%]">
                        <img 
                          src="/ampcgfoundationlogo.png" 
                          alt="AMPCG Logo" 
                          className="h-14 w-auto mb-4 rounded-lg object-contain" 
                          onError={(e) => { e.currentTarget.src = '/header_logo.png'; }}
                        />
                        <p className="text-[12px] font-bold leading-tight">AMPCG LLP</p>
                        <p className="text-[10px] leading-tight text-slate-500 uppercase tracking-widest">Compliance & Audit Professionals</p>
                        <p className="text-[10px] mt-2">www.ampcgllp.com | 832.304.0123</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-bold">{todayStr}</p>
                        <p className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em] mt-1">Verification Record: #{Date.now().toString().slice(-8)}</p>
                    </div>
                 </div>

                 <div className="space-y-8 flex-grow text-sm">
                    <div className="mb-12">
                        <p className="font-bold">TO:</p>
                        <p className="uppercase">{data.recipientOrganization || 'RECORDS DEPARTMENT'}</p>
                        <p className="text-slate-600 italic">Attention: Records / Verification Department</p>
                    </div>

                    <div className="text-center py-4 border-y border-slate-100">
                        <h2 className="text-xl font-black uppercase tracking-tighter">Letter of Service Verification</h2>
                    </div>

                    <p>To Whom It May Concern,</p>

                    <p>
                        Please accept this formal communication as official verification that <strong>{data.volunteerName}</strong> has completed a total of <strong>{data.totalHours} hours</strong> of community service with our organization, AMPCG LLP, and its associated community outreach initiatives.
                    </p>

                    <div className="grid grid-cols-2 gap-8 bg-slate-50 p-6 border rounded-sm">
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Service Start Date</p>
                            <p className="font-bold">{data.startDate ? new Date(data.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Completion Date</p>
                            <p className="font-bold">{data.endDate ? new Date(data.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Assigned Duties & Responsibilities</p>
                            <p className="italic leading-relaxed">{data.dutiesDescription || 'Routine administrative and community support tasks.'}</p>
                        </div>
                    </div>

                    <p>
                        During the tenure of their service, {data.volunteerName} performed all assigned tasks with professionalism and integrity, adhering to our "Good Neighbor" conduct standards.
                    </p>

                    <p>
                        Should you require further verification or have additional inquiries regarding this record, please feel free to contact our administrative office at <strong>{data.verificationPhone}</strong>.
                    </p>
                 </div>

                 <div className="mt-auto pt-10 border-t-[2px] border-black">
                    <div className="flex justify-between items-end">
                        <div className="flex-1 space-y-4">
                            <div className="border-b border-black h-8 max-w-[240px]"></div>
                            <div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-900">Authorized Agency Signature</p>
                                <p className="text-[8px] font-bold text-slate-500 mt-1 uppercase tracking-tighter">Certified Representative • AMPCG Compliance Division</p>
                            </div>
                        </div>

                        <div className="flex-none px-10 text-center">
                             <img 
                               src="/ampcgfoundationlogo.png" 
                               alt="AMPCG Seal" 
                               className="h-12 w-auto mx-auto rounded object-contain" 
                               onError={(e) => { e.currentTarget.src = '/header_logo.png'; }}
                             />
                             <p className="text-[6px] font-black uppercase text-slate-400 tracking-[0.4em] mt-2">Verified Record</p>
                        </div>

                        <div className="flex-1 text-right">
                            <p className="text-sm font-black uppercase text-indigo-950">{currentUser.name}</p>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">{currentUser.position || 'Director of Operations'}</p>
                            <div className="text-[8px] font-bold text-slate-400 space-y-0.5">
                                <p>Employee ID: {currentUser.empId}</p>
                                <p>Date of Dispatch: {todayStr}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="mt-8 text-center">
                        <p className="text-[6px] text-slate-400 uppercase tracking-[0.5em] font-bold">Document Authentication Token: {Date.now().toString(36).toUpperCase()} • Institutional Outreach Division • v11.46</p>
                    </div>
                 </div>

                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03]">
                    <div className="text-[140px] font-black text-black border-[15px] border-black p-20 rounded-full">CERTIFIED</div>
                 </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3 print-hide w-full max-w-xl px-4 flex-wrap">
                <button onClick={onClose} disabled={isEmailing || isGenerating} className="py-3 px-6 bg-white text-slate-800 font-black rounded-sm border border-slate-300 uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all disabled:opacity-50">Abort</button>
                <button onClick={handleExecutePrint} className="py-3 px-6 bg-indigo-700 text-white font-black rounded-sm shadow-xl hover:bg-indigo-800 transition-all uppercase tracking-widest text-[11px] flex items-center justify-center gap-2">
                    <span>🖨️</span> Execute Print
                </button>
                <button 
                    onClick={handleEmail}
                    disabled={isEmailing || isGenerating}
                    className="py-3 px-6 bg-indigo-600 text-white font-black rounded-sm shadow-xl hover:bg-indigo-700 transition-all uppercase tracking-widest text-[11px] flex items-center justify-center gap-2 disabled:bg-slate-400"
                >
                    {isEmailing ? (
                         <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Dispatching...
                        </>
                    ) : (
                        <><span>📧</span> Direct Email</>
                    )}
                </button>
                <button onClick={handleSaveFile} disabled={isEmailing || isGenerating} className="py-3 px-6 bg-slate-900 text-white font-black rounded-sm shadow-2xl hover:bg-black transition-all uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-2 disabled:bg-slate-400">
                    {isGenerating ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Archiving...
                        </>
                    ) : (
                        <>
                            <span>📥</span> Save & Download PDF
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default PrintableCommunityService;
