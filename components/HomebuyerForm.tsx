
import React, { useState, useMemo } from 'react';
import { HomebuyerFormData, HomebuyerHouseholdMember } from '../types';

interface HomebuyerFormProps {
  onClose: () => void;
  onSubmit?: (data: HomebuyerFormData) => void;
}

const initialMember: HomebuyerHouseholdMember = {
    unitNum: '', numBdrms: '', occupantCode: '', percentMedCode: '',
    hispanic: false, raceCode: '', size: '', typeCode: '', assistanceCode: '', totalMonthlyRent: ''
};

const initialData: HomebuyerFormData = {
    submissionType: 'Original',
    completerInfo: '',
    participantName: '',
    idisId: '',
    activityName: '',
    chdo: {
        limitedFunding: 'No',
        fundedWithCr: 'No',
        chdoActingAs: '',
        initialFundingSiteControl: 'No',
        activityGoingForward: 'Yes'
    },
    objectiveCode: '',
    outcomeCode: '',
    specialCharacteristics: {
        cdbgStrategy: false, localTarget: false, majorDisaster: false, historicPreservation: false,
        brownfield: false, conversion: false, colonia: false, faithBased: 'No'
    },
    activityInfo: {
        typeCode: '', homebuyerName: '', street: '', city: '', state: '', zip: '', countyCode: '',
        estHomeUnits: '', estHomeCost: '', multiAddress: 'No', loanGuarantee: 'No'
    },
    developer: {
        typeCode: '', name: '', street: '', city: '', state: '', zip: ''
    },
    completionInfo: {
        propertyTypeCode: '', fhaInsured: 'No', leasePurchase: 'No', leaseDate: '',
        completedUnitsTotal: '', completedUnitsHome: '',
        energyStarTotal: '', energyStarHome: '',
        accessible504Total: '', accessible504Home: '',
        pjImposedAffordability: ''
    },
    financials: {
        propertyCosts: { amortizedLoan: 0, grant: 0, deferredLoan: 0, other: 0 },
        downpaymentAssistance: { amortizedLoan: 0, grant: 0, deferredLoan: 0, other: 0 },
        chdoLoan: 0,
        publicFunds: { otherFederal: 0, stateLocal: 0, taxExempt: 0 },
        privateFunds: { privateLoans: 0, ownerCash: 0, privateGrants: 0 }
    },
    householdCharacteristics: [{ ...initialMember }]
};

const HomebuyerForm: React.FC<HomebuyerFormProps> = ({ onClose, onSubmit }) => {
    const [formData, setFormData] = useState<HomebuyerFormData>(initialData);
    const [activeTab, setActiveTab] = useState<'Setup' | 'Activity' | 'Completion' | 'Financials' | 'Household'>('Setup');

    const handleUpdate = (path: string, value: any) => {
        setFormData(prev => {
            const newState = { ...prev };
            const keys = path.split('.');
            let current: any = newState;
            for (let i = 0; i < keys.length - 1; i++) {
                current = current[keys[i]];
            }
            current[keys[keys.length - 1]] = value;
            return newState;
        });
    };

    const handleMemberUpdate = (index: number, field: keyof HomebuyerHouseholdMember, value: any) => {
        const newMembers = [...formData.householdCharacteristics];
        newMembers[index] = { ...newMembers[index], [field]: value };
        setFormData({ ...formData, householdCharacteristics: newMembers });
    };

    const addMember = () => setFormData({ ...formData, householdCharacteristics: [...formData.householdCharacteristics, { ...initialMember }] });
    
    const totals = useMemo(() => {
        const p = formData.financials.propertyCosts;
        const d = formData.financials.downpaymentAssistance;
        const pub = formData.financials.publicFunds;
        const priv = formData.financials.privateFunds;

        const propTotal = p.amortizedLoan + p.grant + p.deferredLoan + p.other;
        const downTotal = d.amortizedLoan + d.grant + d.deferredLoan + d.other;
        const homeTotal = propTotal + downTotal + formData.financials.chdoLoan;
        const publicTotal = pub.otherFederal + pub.stateLocal + pub.taxExempt;
        const privateTotal = priv.privateLoans + priv.ownerCash + priv.privateGrants;
        const grandTotal = homeTotal + publicTotal + privateTotal;

        return { propTotal, downTotal, homeTotal, publicTotal, privateTotal, grandTotal };
    }, [formData.financials]);

    const Input = ({ label, path, type = "text", className = "" }: { label: string, path: string, type?: string, className?: string }) => {
        const getValue = () => {
            const keys = path.split('.');
            let current: any = formData;
            keys.forEach(k => current = current?.[k]);
            return current ?? '';
        };

        return (
            <div className={className}>
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
                <input 
                    type={type} 
                    value={getValue()} 
                    onChange={e => handleUpdate(path, type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)} 
                    className="w-full p-2.5 border-b-2 border-slate-200 focus:border-slate-800 transition-colors text-sm font-bold text-slate-900 bg-transparent outline-none"
                />
            </div>
        );
    };

    return (
        <div className="bg-slate-50 rounded-sm shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-fade-in-fast">
            <header className="p-8 border-b bg-white flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-6">
                    <div className="bg-slate-900 text-white p-3 rounded-sm font-black text-xl tracking-tighter">HUD-11.46</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none">Homebuyer Entry & Reconciliation</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] mt-1.5">Consolidated HOME Program Data Interface</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-slate-300 hover:text-slate-900 text-5xl font-thin transition-colors leading-none">&times;</button>
            </header>

            <nav className="flex bg-white border-b overflow-x-auto no-scrollbar">
                {(['Setup', 'Activity', 'Completion', 'Financials', 'Household'] as const).map(tab => (
                    <button 
                        key={tab} 
                        onClick={() => setActiveTab(tab)}
                        className={`px-10 py-5 text-[11px] font-black uppercase tracking-widest transition-all border-b-[3px] ${activeTab === tab ? 'border-slate-900 text-slate-900 bg-slate-50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                    >
                        {tab}
                    </button>
                ))}
            </nav>

            <div className="flex-1 overflow-y-auto p-12 bg-white custom-scrollbar">
                {activeTab === 'Setup' && (
                    <div className="space-y-12 animate-fade-in-fast max-w-4xl mx-auto">
                        <section className="space-y-8">
                            <div className="border-l-4 border-slate-900 pl-6 mb-8">
                                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">A. Administrative Header</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">General Activity Identification</p>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                <div className="col-span-2">
                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Submission Classification</label>
                                    <div className="flex flex-wrap gap-2">
                                        {(['Original', 'Change', 'Transfer', 'Revision'] as const).map(t => (
                                            <button 
                                                key={t} 
                                                onClick={() => handleUpdate('submissionType', t)} 
                                                className={`px-6 py-2.5 rounded-sm text-[10px] font-black uppercase tracking-widest transition-all border-2 ${formData.submissionType === t ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400'}`}
                                            >
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <Input label="Authorized Completer" path="completerInfo" className="md:col-span-2" />
                                <Input label="Participant Designation" path="participantName" />
                                <Input label="IDIS Activity Identifier" path="idisId" />
                                <Input label="Activity Nomenclature" path="activityName" className="md:col-span-2" />
                            </div>
                        </section>

                        <section className="space-y-8 pt-8 border-t border-slate-100">
                            <div className="border-l-4 border-slate-900 pl-6 mb-8">
                                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">B. CHDO Qualifications</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Community Housing Development Org Status</p>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                                <div>
                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Funded with CR?</label>
                                    <select value={formData.chdo.fundedWithCr} onChange={e => handleUpdate('chdo.fundedWithCr', e.target.value)} className="w-full p-2.5 border-b-2 border-slate-200 bg-transparent font-bold text-sm outline-none focus:border-slate-800">
                                        <option>No</option><option>Yes</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">CHDO Designation</label>
                                    <select value={formData.chdo.chdoActingAs} onChange={e => handleUpdate('chdo.chdoActingAs', e.target.value)} className="w-full p-2.5 border-b-2 border-slate-200 bg-transparent font-bold text-sm outline-none focus:border-slate-800">
                                        <option value="">-- Unspecified --</option><option value="1">Owner</option><option value="2">Sponsor</option><option value="3">Developer</option>
                                    </select>
                                </div>
                                <Input label="Objective Code" path="objectiveCode" />
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'Activity' && (
                    <div className="space-y-12 animate-fade-in-fast max-w-4xl mx-auto">
                        <section className="space-y-8">
                            <div className="border-l-4 border-slate-900 pl-6 mb-8">
                                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">E. Operational Logistics</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Activity and Location Mapping</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                                <Input label="Activity Type Code" path="activityInfo.typeCode" />
                                <Input label="Homebuyer Identity" path="activityInfo.homebuyerName" className="md:col-span-2" />
                                <Input label="Street Address" path="activityInfo.street" className="md:col-span-2" />
                                <Input label="City" path="activityInfo.city" />
                                <Input label="State" path="activityInfo.state" />
                                <Input label="Postal Code" path="activityInfo.zip" />
                                <Input label="County Identifier" path="activityInfo.countyCode" />
                            </div>
                        </section>
                        <section className="space-y-8 pt-8 border-t border-slate-100">
                             <div className="border-l-4 border-slate-900 pl-6 mb-8">
                                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter">F. Development Entity</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Developer Details</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                <Input label="Entity Name" path="developer.name" />
                                <Input label="Developer Type Code" path="developer.typeCode" />
                                <Input label="Corporate Address" path="developer.street" className="md:col-span-2" />
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'Financials' && (
                    <div className="space-y-12 animate-fade-in-fast max-w-5xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                            <div className="lg:col-span-2 space-y-12">
                                <section>
                                    <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.3em] mb-8 border-b-2 border-slate-900 pb-2">Property Acquisition Costs</h3>
                                    <div className="grid grid-cols-2 gap-8">
                                        <Input type="number" label="Amortized Principal" path="financials.propertyCosts.amortizedLoan" />
                                        <Input type="number" label="Grant Allocation" path="financials.propertyCosts.grant" />
                                        <Input type="number" label="Deferred (DPL)" path="financials.propertyCosts.deferredLoan" />
                                        <Input type="number" label="Supplemental Funds" path="financials.propertyCosts.other" />
                                    </div>
                                </section>
                                <section>
                                    <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.3em] mb-8 border-b-2 border-slate-900 pb-2">Downpayment Assistance</h3>
                                    <div className="grid grid-cols-2 gap-8">
                                        <Input type="number" label="Amortized Assist" path="financials.downpaymentAssistance.amortizedLoan" />
                                        <Input type="number" label="Assistance Grant" path="financials.downpaymentAssistance.grant" />
                                        <Input type="number" label="Deferred Assist" path="financials.downpaymentAssistance.deferredLoan" />
                                        <Input type="number" label="Other Assistance" path="financials.downpaymentAssistance.other" />
                                    </div>
                                </section>
                            </div>
                            
                            <aside className="space-y-8">
                                <div className="bg-slate-100 p-8 rounded-sm border border-slate-200">
                                    <h3 className="text-[10px] font-black uppercase text-slate-900 tracking-[0.3em] mb-6 border-b border-slate-300 pb-3">Financial Recap</h3>
                                    <div className="space-y-6">
                                        <div className="flex justify-between items-end border-b border-slate-200 pb-2">
                                            <span className="text-[9px] font-bold uppercase text-slate-400">HOME Property Subtotal</span>
                                            <span className="font-mono text-sm font-black text-slate-900">${totals.propTotal.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between items-end border-b border-slate-200 pb-2">
                                            <span className="text-[9px] font-bold uppercase text-slate-400">Assistance Subtotal</span>
                                            <span className="font-mono text-sm font-black text-slate-900">${totals.downTotal.toLocaleString()}</span>
                                        </div>
                                        <div className="pt-4">
                                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Activity Grand Total</p>
                                            <p className="text-4xl font-black text-slate-900 tracking-tighter">${totals.grandTotal.toLocaleString()}</p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="space-y-6">
                                    <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b pb-2">Secondary Funding</h4>
                                    <Input type="number" label="Private Lending" path="financials.privateFunds.privateLoans" />
                                    <Input type="number" label="Owner Contribution" path="financials.privateFunds.ownerCash" />
                                </div>
                            </aside>
                        </div>
                    </div>
                )}

                {activeTab === 'Household' && (
                    <div className="space-y-8 animate-fade-in-fast">
                         <section className="bg-white border border-slate-200 rounded-sm overflow-hidden">
                            <div className="flex justify-between items-center p-6 bg-slate-50 border-b">
                                <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">K. Household Demographic Matrix</h3>
                                <button onClick={addMember} className="py-2.5 px-6 bg-slate-900 text-white rounded-sm text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all">+ Register Row</button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead className="bg-slate-100 border-b border-slate-200">
                                        <tr className="text-slate-500">
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Unit #</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Bedrooms</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Occupant</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">% Median</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Hispanic</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Race Code</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Size</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Type</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px] border-r">Assistance</th>
                                            <th className="p-4 font-black uppercase tracking-tighter text-[9px]">Mo. Rent</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {formData.householdCharacteristics.map((m, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="p-2 border-r"><input value={m.unitNum} onChange={e => handleMemberUpdate(idx, 'unitNum', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.numBdrms} onChange={e => handleMemberUpdate(idx, 'numBdrms', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.occupantCode} onChange={e => handleMemberUpdate(idx, 'occupantCode', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.percentMedCode} onChange={e => handleMemberUpdate(idx, 'percentMedCode', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r text-center"><input type="checkbox" checked={m.hispanic} onChange={e => handleMemberUpdate(idx, 'hispanic', e.target.checked)} className="h-4 w-4 rounded-sm border-slate-300 accent-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.raceCode} onChange={e => handleMemberUpdate(idx, 'raceCode', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.size} onChange={e => handleMemberUpdate(idx, 'size', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.typeCode} onChange={e => handleMemberUpdate(idx, 'typeCode', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2 border-r"><input value={m.assistanceCode} onChange={e => handleMemberUpdate(idx, 'assistanceCode', e.target.value)} className="w-full bg-transparent p-2 outline-none font-bold text-center text-slate-900" /></td>
                                                <td className="p-2"><input value={m.totalMonthlyRent} onChange={e => handleMemberUpdate(idx, 'totalMonthlyRent', e.target.value)} className="w-full bg-transparent p-2 outline-none font-black text-center text-slate-900" /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}
            </div>

            <footer className="p-8 border-t bg-slate-100 flex justify-between items-center flex-shrink-0">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic">
                    Certification under HUD guidelines required for all submissions.
                </p>
                <div className="flex gap-4">
                    <button onClick={onClose} className="py-4 px-10 bg-white border border-slate-200 text-slate-600 font-black rounded-sm uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all">Cancel</button>
                    <button 
                        onClick={() => {
                          if (typeof onSubmit === 'function') {
                            onSubmit(formData);
                          }
                        }}
                        className="py-4 px-16 bg-slate-900 text-white font-black rounded-sm shadow-xl hover:bg-black active:scale-95 transition-all uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-3"
                    >
                        <span>✓</span> Authenticate & Finalize Record
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default HomebuyerForm;
