import React from 'react';
import { ComplianceBinItem } from '../types';
import { Printer, X } from 'lucide-react';

interface PrintableHopwaProps {
  item: ComplianceBinItem;
  onClose: () => void;
}

export const PrintableHopwa: React.FC<PrintableHopwaProps> = ({ item, onClose }) => {
  const { packetData, clientName } = item;

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-900 overflow-y-auto print:bg-white flex flex-col items-center">
      <div className="w-full max-w-4xl bg-slate-900 print:hidden p-4 flex justify-between items-center sticky top-0 z-10 border-b border-slate-700">
        <h2 className="text-white font-bold">Generated HOPWA Packet: {clientName}</h2>
        <div className="flex gap-4">
          <button onClick={() => window.print()} className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-indigo-500">
            <Printer className="w-4 h-4" /> Print Document
          </button>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800">
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="bg-white text-black p-12 w-full max-w-4xl min-h-[11in] shadow-2xl print:shadow-none print:p-0 my-8 print:my-0 border border-slate-200">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b-2 border-black pb-4">
          <div className="font-serif">
            <h1 className="text-4xl font-bold tracking-tight text-blue-900">TEXAS</h1>
            <h2 className="text-xl text-slate-700">Department of</h2>
            <h2 className="text-xl text-slate-700">State Health Services</h2>
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-black uppercase">DSHS HOPWA Program</h1>
            <h2 className="text-xl font-bold uppercase">Enrollment Packet</h2>
          </div>
        </div>

        <div className="bg-slate-200 border-2 border-black text-center py-1 font-bold mb-4">
          Eligible Individual
        </div>

        <div className="grid grid-cols-2 gap-y-6 gap-x-8 mb-8 text-sm">
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-32">Client Name:</span>
              <span className="flex-1 font-mono text-blue-800">{clientName}</span>
            </div>
          </div>
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-32">DOB:</span>
              <span className="flex-1 font-mono text-blue-800">{packetData.dob}</span>
            </div>
          </div>
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-48">Client ID/File Number:</span>
              <span className="flex-1 font-mono text-blue-800">{item.id}</span>
            </div>
          </div>
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-48">SSN (Last 4):</span>
              <span className="flex-1 font-mono text-blue-800">***-**-{packetData.ssn}</span>
            </div>
          </div>
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-48">Household Size at Entry:</span>
              <span className="flex-1 font-mono text-blue-800">{packetData.householdSize}</span>
            </div>
          </div>
          <div>
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-48">Phone Number:</span>
              <span className="flex-1 font-mono text-blue-800">{packetData.phone}</span>
            </div>
          </div>
          <div className="col-span-2">
            <div className="flex border-b border-black pb-1">
              <span className="font-bold w-32">Address:</span>
              <span className="flex-1 font-mono text-blue-800">{packetData.address}</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-200 border-2 border-black text-center py-1 font-bold mb-4">
          File Structure Checklist
        </div>

        <div className="space-y-4 text-sm font-medium">
          <div className="font-bold underline">Eligibility Documentation</div>
          <p className="text-xs italic text-slate-600 mb-2">Eligibility must be confirmed before program entry and recertifications.</p>
          
          <div className="flex gap-2 items-start">
            <div className="w-4 h-4 border border-black flex items-center justify-center bg-blue-50 mt-0.5">
              {packetData.hivStatusVerified && <span className="text-blue-800 text-xs font-bold">X</span>}
            </div>
            <div>
              <span className="font-bold">Proof of HIV seropositivity for at least one household member</span>
              <p className="text-xs italic text-slate-600">The DSHS HOPWA Program Manual outlines acceptable forms of documentation. Documentation must predate the program entry date.</p>
            </div>
          </div>

          <div className="flex gap-2 items-start">
            <div className="w-4 h-4 border border-black flex items-center justify-center bg-blue-50 mt-0.5">
              <span className="text-blue-800 text-xs font-bold">X</span>
            </div>
            <div>
              <span className="font-bold">Proof of gross income for all household members 18 years of age and older</span>
              <p className="text-xs italic text-slate-600">Reported Monthly Income: ${packetData.monthlyIncome}</p>
            </div>
          </div>
          
          <div className="flex gap-2 items-start mt-8">
            <div className="w-4 h-4 border border-black flex items-center justify-center bg-blue-50 mt-0.5">
              {packetData.consentGiven && <span className="text-blue-800 text-xs font-bold">X</span>}
            </div>
            <div>
              <span className="font-bold">Form F - Consent to Release and/or Obtain Confidential Information Signed</span>
              <p className="text-xs italic text-slate-600">Signed electronically via intake portal.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
