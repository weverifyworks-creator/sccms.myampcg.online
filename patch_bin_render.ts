import * as fs from 'fs';
let code = fs.readFileSync('components/ComplianceBinModal.tsx', 'utf-8');

const newRender = `
{selectedItem.packetData?.type === 'Annual Certification CMS' ? (
    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
        <div className="col-span-2">
            <h3 className="font-bold text-white mb-4 border-b border-slate-700 pb-2">Annual Certification Review</h3>
        </div>
        <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Program Type</label>
            <div className="font-bold text-indigo-400">{selectedItem.packetData.programType || 'N/A'}</div>
        </div>
        <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">CMS Record ID</label>
            <div className="font-mono text-white text-xs">{selectedItem.packetData.cmsRecordId || 'N/A'}</div>
        </div>
        <div className="col-span-2">
            <p className="text-sm text-slate-300">This client has submitted all required documents (Application, Income, TIC, Residency, Disability Verification) for their annual compliance check.</p>
        </div>
    </div>
) : selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? (
`;

code = code.replace("{selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? (", newRender);

fs.writeFileSync('components/ComplianceBinModal.tsx', code);
