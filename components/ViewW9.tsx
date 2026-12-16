import React, { useState } from 'react';
import { W9Data } from '../types';

interface ViewW9Props {
  onClose: () => void;
  w9Data: W9Data;
}

const Checkbox: React.FC<{ checked: boolean, label: string }> = ({ checked, label }) => (
    <div className="flex items-center">
        <div className="w-4 h-4 border border-black flex items-center justify-center mr-1">
            {checked && <span className="font-bold">X</span>}
        </div>
        <span className="text-xs">{label}</span>
    </div>
);

const InfoField: React.FC<{label: string, value: string, fullWidth?: boolean}> = ({label, value, fullWidth}) => (
    <div className={`border-b border-gray-400 py-1 ${fullWidth ? 'col-span-2' : ''}`}>
        <span className="text-xs text-gray-600 block">{label}</span>
        <span className="text-sm font-semibold">{value || <span className="text-gray-400 italic">N/A</span>}</span>
    </div>
);


const ViewW9: React.FC<ViewW9Props> = ({ onClose, w9Data }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('w9-view-content');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`W9-Form-${w9Data.name.replace(' ', '_')}.pdf`);
      } catch (error) {
        console.error("Error generating PDF:", error);
        alert("Could not generate PDF.");
      } finally {
          setIsGenerating(false);
      }
    } else {
        setIsGenerating(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-gray-700 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Completed W-9 Form</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div id="w9-view-content" className="flex-1 overflow-y-auto p-6 space-y-4">
        <header className="text-center mb-4">
            {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG W-9 Form Logo" className="w-72 h-auto mx-auto mb-4"/>
            <h2 className="text-xl font-bold">Form W-9</h2>
            <p className="text-sm text-gray-600">(Rev. October 2018) Department of the Treasury Internal Revenue Service</p>
        </header>

        <div className="border border-black p-4 text-sm">
            <div className="grid grid-cols-2 gap-x-4">
                 <InfoField label="1. Name (as shown on your income tax return)" value={w9Data.name} fullWidth />
                 <InfoField label="2. Business name/disregarded entity name, if different from above" value={w9Data.businessName} fullWidth />
                 
                 <div className="col-span-2 mt-4">
                    <p className="text-xs font-semibold mb-1">3. Federal tax classification</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1">
                        <Checkbox label="Individual/sole proprietor or single-member LLC" checked={w9Data.taxClassification === 'Individual'} />
                        <Checkbox label="C Corporation" checked={w9Data.taxClassification === 'C Corp'} />
                        <Checkbox label="S Corporation" checked={w9Data.taxClassification === 'S Corp'} />
                        <Checkbox label="Partnership" checked={w9Data.taxClassification === 'Partnership'} />
                        <Checkbox label="Trust/Estate" checked={w9Data.taxClassification === 'Trust/Estate'} />
                        <Checkbox label="Limited Liability Company" checked={w9Data.taxClassification === 'LLC'} />
                    </div>
                    {w9Data.taxClassification === 'LLC' && <p className="text-xs mt-1">LLC Tax Class: <span className="font-bold">{w9Data.llcTaxClass}</span></p>}
                 </div>
                 
                 <div className="col-span-2 mt-4">
                    <p className="text-xs font-semibold mb-1">4. Exemptions</p>
                     <div className="grid grid-cols-2 gap-x-4">
                        <InfoField label="Exempt payee code (if any)" value={w9Data.exemptPayeeCode} />
                     </div>
                 </div>

                 <InfoField label="5. Address (number, street, and apt. or suite no.)" value={w9Data.address} fullWidth />
                 <InfoField label="6. City, state, and ZIP code" value={w9Data.cityStateZip} fullWidth />
            </div>

            <div className="mt-4 pt-4 border-t-4 border-black">
                <h2 className="font-bold text-center">Part I: Taxpayer Identification Number (TIN)</h2>
                <div className="flex items-center justify-center gap-4 p-4 mt-2">
                    {w9Data.ssn ? (
                        <div className="w-1/2">
                            <span className="text-sm font-semibold">Social Security Number</span>
                            <p className="p-2 border rounded mt-1 font-mono tracking-widest bg-gray-100">{`***-**-${w9Data.ssn.slice(-4)}`}</p>
                        </div>
                    ) : (
                         <div className="w-1/2">
                             <span className="text-sm font-semibold">Employer Identification Number</span>
                            <p className="p-2 border rounded mt-1 font-mono tracking-widest bg-gray-100">{`**-${w9Data.ein.slice(2, -4)}****`}</p>
                        </div>
                    )}
                </div>
            </div>

             <div className="mt-4 pt-4 border-t-4 border-black">
                <h2 className="font-bold">Part II: Certification</h2>
                <div className="flex items-end gap-4 mt-2">
                    <div className="flex-grow">
                        <span className="text-sm font-semibold block mb-1">Signature of U.S. person</span>
                        <div className="border rounded-lg bg-gray-100 p-1">
                            <img src={w9Data.signature} alt="User Signature" className="h-24 w-full object-contain" />
                        </div>
                    </div>
                    <div className="flex-shrink-0">
                         <span className="text-sm font-semibold block mb-1">Date</span>
                         <p className="border-b border-gray-400 p-2 font-semibold">{w9Data.date}</p>
                    </div>
                </div>
            </div>
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
        <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
            {isGenerating ? 'Generating...' : 'Download as PDF'}
        </button>
      </footer>
    </div>
  );
};

export default ViewW9;