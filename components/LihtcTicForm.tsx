
import React, { useState, useEffect, useMemo } from 'react';
import { LihtcProperty, LihtcTicFormData, TicHouseholdMember, TicIncome, TicAsset, LihtcDocument, CorrectionItem, IncomeWorksheetData } from '../types';
import IncomeWorksheet from './IncomeWorksheet';

interface LihtcTicFormProps {
  onClose: () => void;
  properties: LihtcProperty[];
  onSubmit?: (data: LihtcTicFormData) => void;
  initialData?: LihtcTicFormData | null;
  docToCorrect?: LihtcDocument | null;
}

const initialMember: Omit<TicHouseholdMember, 'id'> = { lastName: '', firstName: '', relationship: '', dob: '', email: '', studentStatus: 'NA', ssnLastFour: '', sex: '', ethnicity: '', race: [], disabled: '' };
const initialAsset: Omit<TicAsset, 'id' | 'memberId'> = { type: '', cd: '', nr: '', cashValue: 0, ai: 0 };
const initialIncome: Omit<TicIncome, 'memberId'> = { employmentWages: 0, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0 };


const LihtcTicForm: React.FC<LihtcTicFormProps> = ({ onClose, properties, onSubmit, initialData, docToCorrect }) => {
    const defaultFormData: LihtcTicFormData = {
        certificationOption: 'Initial Certification', otherTransferUnit: '', effectiveDate: new Date().toISOString().split('T')[0], moveInDate: new Date().toISOString().split('T')[0], propertyId: '', propertyName: '', county: '', bin: '', cmts: '', unitNumber: '', bedrooms: '', address: '',
        email: '',
        householdMembers: [{ ...initialMember, id: `m-${Date.now()}`, relationship: 'HEAD' }],
        incomes: [], 
        assets: [], totalNonNecessaryPersonalProperty: 0, currentIncomeLimit: 0, programSelections: {}, isOverIncome: false,
        tenantPaidRent: 0, utilityAllowance: 0, rentalAssistance: 0, otherFees: 0, applicableRentLimit: 0, isFederalAssistance: 'No', federalAssistanceType: '', otherFederalAssistance: '',
        areAllFullTimeStudents: 'No', studentExplanationCode: '', studentExplanationDocAttached: false, doNotWishToFurnishDemographics: false, 
        tenantSignatureDates: [], ownerSignatureDate: '', incomeWorksheets: []
    };
    
    const [formData, setFormData] = useState<LihtcTicFormData>(initialData || defaultFormData);
    const [correctionItems, setCorrectionItems] = useState<CorrectionItem[]>([]);
    const [worksheetForMember, setWorksheetForMember] = useState<TicHouseholdMember | null>(null);

    useEffect(() => {
        if (docToCorrect && docToCorrect.correctionItems) {
            setCorrectionItems(docToCorrect.correctionItems);
        } else {
            setCorrectionItems([]);
        }
    }, [docToCorrect]);

    const handleCorrectionToggle = (itemId: string) => {
        setCorrectionItems(prev => prev.map(item => 
            item.id === itemId ? { ...item, isComplete: !item.isComplete } : item
        ));
    };

    const allCorrectionsComplete = useMemo(() => {
        if (!docToCorrect || !correctionItems.length) return true;
        return correctionItems.every(item => item.isComplete);
    }, [correctionItems, docToCorrect]);
    
    // Sync incomes array with members array without dropping orphaned/legacy income entries
    useEffect(() => {
        setFormData(prev => {
            const memberIds = new Set(prev.householdMembers.map(m => m.id));
            const matchedIncomes = prev.incomes.filter(i => memberIds.has(i.memberId));
            const orphanedIncomes = prev.incomes.filter(i => !memberIds.has(i.memberId));
            const matchedMemberIds = new Set(matchedIncomes.map(i => i.memberId));

            const updatedIncomes: TicIncome[] = [];
            let orphanIndex = 0;

            for (const member of prev.householdMembers) {
                const existing = matchedIncomes.find(i => i.memberId === member.id);
                if (existing) {
                    updatedIncomes.push(existing);
                } else if (!matchedMemberIds.has(member.id) && orphanIndex < orphanedIncomes.length) {
                    const fallback = orphanedIncomes[orphanIndex++];
                    updatedIncomes.push({
                        employmentWages: fallback.employmentWages || 0,
                        socSecurityPensions: fallback.socSecurityPensions || 0,
                        publicAssistance: fallback.publicAssistance || 0,
                        otherIncome: fallback.otherIncome || 0,
                        memberId: member.id,
                    });
                } else {
                    updatedIncomes.push({ memberId: member.id, ...initialIncome });
                }
            }

            const same =
                updatedIncomes.length === prev.incomes.length &&
                updatedIncomes.every((u, idx) => {
                    const p = prev.incomes[idx];
                    return p && p.memberId === u.memberId && p.employmentWages === u.employmentWages && p.socSecurityPensions === u.socSecurityPensions && p.publicAssistance === u.publicAssistance && p.otherIncome === u.otherIncome;
                });
            if (same) return prev;
            return { ...prev, incomes: updatedIncomes };
        });
    }, [formData.householdMembers]);

    useEffect(() => {
      if (initialData) {
        const firstMemberId = initialData.householdMembers?.[0]?.id || `m-${Date.now()}`;
        const members = initialData.householdMembers && initialData.householdMembers.length > 0
          ? initialData.householdMembers
          : [{ ...initialMember, id: firstMemberId, relationship: 'HEAD' }];
        const memberIds = new Set(members.map(m => m.id));
        const normalizedIncomes = members.map((m, idx) => {
          const direct = initialData.incomes?.find(i => i.memberId === m.id);
          if (direct) return direct;
          const byIdx = initialData.incomes?.[idx];
          if (byIdx && !memberIds.has(byIdx.memberId)) {
            return { ...byIdx, memberId: m.id };
          }
          return { memberId: m.id, ...initialIncome };
        });
        const normalizedAssets = (initialData.assets || []).map(a =>
          memberIds.has(a.memberId) ? a : { ...a, memberId: members[0].id }
        );
        setFormData({
          ...defaultFormData,
          ...initialData,
          householdMembers: members,
          incomes: normalizedIncomes,
          assets: normalizedAssets,
        });
      }
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
             setFormData(p => ({ ...p, [name]: checked }));
        } else if (type === 'number') {
            setFormData(p => ({ ...p, [name]: parseFloat(value) || 0 }));
        } else {
             setFormData(p => ({ ...p, [name]: value }));
        }
    };
    
    const handlePropertyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedName = e.target.value;
        const property = properties.find(p => p.name.toLowerCase() === selectedName.toLowerCase());
        
        if (property) {
            // Matched an existing property
            setFormData(prev => ({
                ...prev,
                propertyId: property.id,
                propertyName: property.name,
                address: property.address || ''
            }));
        } else {
            // New/custom property name, allow editing address
            setFormData(prev => ({
                ...prev,
                propertyId: '', // Important to clear this
                propertyName: selectedName,
                // Clear address only if we are switching from a selected property
                address: prev.propertyId ? '' : prev.address
            }));
        }
    };

    // Household Members
    const addMember = () => {
        if (formData.householdMembers.length >= 7) return;
        const newId = `m-${Date.now()}`;
        setFormData(p => ({ ...p, 
            householdMembers: [...p.householdMembers, { ...initialMember, id: newId }],
        }));
    }
    const removeMember = (id: string) => {
        if (formData.householdMembers.length <= 1) return;
        setFormData(p => ({ ...p, 
            householdMembers: p.householdMembers.filter(m => m.id !== id), 
            assets: p.assets.filter(a => a.memberId !== id),
            incomeWorksheets: p.incomeWorksheets?.filter(ws => ws.memberId !== id)
        }));
    };
    const updateMember = (id: string, field: keyof TicHouseholdMember, value: any) => setFormData(p => ({ ...p, householdMembers: p.householdMembers.map(m => m.id === id ? { ...m, [field]: value } : m) }));
    
    // Incomes
    const updateIncome = (memberId: string, field: keyof Omit<TicIncome, 'memberId'>, value: number) => {
        setFormData(p => ({ ...p, incomes: p.incomes.map(i => i.memberId === memberId ? {...i, [field]: value} : i) }));
    }

    const handleSaveWorksheet = (worksheet: IncomeWorksheetData) => {
        setFormData(prev => {
            const updatedIncomes = prev.incomes.map(income => {
                if (income.memberId === worksheet.memberId) {
                    // For simplicity, we put the total calculated amount into the Employment/Wages field.
                    // A more complex implementation could distribute it.
                    return { ...income, employmentWages: worksheet.totalAnnualIncome, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0 };
                }
                return income;
            });

            const existingWorksheets = prev.incomeWorksheets || [];
            const newWorksheets = existingWorksheets.filter(ws => ws.memberId !== worksheet.memberId);
            newWorksheets.push(worksheet);

            return { ...prev, incomes: updatedIncomes, incomeWorksheets: newWorksheets };
        });
        setWorksheetForMember(null);
    };
    
    // Assets
    const addAsset = (memberId: string) => setFormData(p => ({...p, assets: [...p.assets, { id: `a-${Date.now()}`, memberId, ...initialAsset }]}));
    const removeAsset = (assetId: string) => setFormData(p => ({ ...p, assets: p.assets.filter(a => a.id !== assetId)}));
    const updateAsset = (assetId: string, field: keyof TicAsset, value: any) => {
        setFormData(p => ({ ...p, assets: p.assets.map(a => a.id === assetId ? { ...a, [field]: value } : a) }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (typeof onSubmit === 'function') {
            onSubmit(formData);
        }
    };

  return (
    <>
      {worksheetForMember && (
          <IncomeWorksheet 
              member={worksheetForMember}
              existingWorksheet={formData.incomeWorksheets?.find(ws => ws.memberId === worksheetForMember.id)}
              onClose={() => setWorksheetForMember(null)}
              onSave={handleSaveWorksheet}
          />
      )}
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl border-t-8 border-blue-800 max-h-[90vh] flex flex-col">
        <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
          <h1 className="text-2xl font-bold text-gray-800">Tenant Income Certification (TIC)</h1>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {docToCorrect && docToCorrect.correctionItems && (
              <fieldset className="bg-yellow-50 p-4 rounded-lg shadow-sm border border-yellow-300">
                  <legend className="text-lg font-bold text-yellow-800 px-2">Corrections Required</legend>
                  <p className="text-sm text-gray-700 mb-2 italic">Supervisor Notes: "{docToCorrect.correctionNotes}"</p>
                  <div className="space-y-2">
                      {correctionItems.map(item => (
                          <label key={item.id} className="flex items-center p-2 bg-white rounded border cursor-pointer hover:bg-yellow-100">
                              <input type="checkbox" checked={item.isComplete} onChange={() => handleCorrectionToggle(item.id)} className="h-4 w-4 text-blue-600" />
                              <span className="ml-3 text-sm text-gray-800">{item.text}</span>
                          </label>
                      ))}
                  </div>
                  {!allCorrectionsComplete && <p className="text-red-600 text-sm font-semibold mt-2">All corrections must be completed before resubmitting.</p>}
              </fieldset>
          )}
          <fieldset className="bg-white p-4 rounded-lg shadow-sm border">
            <legend className="text-lg font-bold text-gray-700 px-2">Certification Details</legend>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-center mt-2">
               <select name="certificationOption" value={formData.certificationOption} onChange={handleChange} className="p-2 border rounded-md bg-white" required>
                  <option value="">-- Certification Type* --</option>
                  <option value="Initial Certification">Initial Certification</option>
                  <option value="Recertification">Recertification</option>
                  <option value="Other">Other</option>
              </select>
              <input name="otherTransferUnit" value={formData.otherTransferUnit} onChange={handleChange} placeholder="*Transfer from Unit #" className="p-2 border rounded-md" disabled={formData.certificationOption !== 'Other'} />
              <div>
                  <label className="text-xs text-gray-700">Effective Date*</label>
                  <input name="effectiveDate" type="date" value={formData.effectiveDate} onChange={handleChange} className="w-full p-2 border rounded-md" required title="Effective Date" />
              </div>
              <div>
                  <label className="text-xs text-gray-700">Move-In Date*</label>
                  <input name="moveInDate" type="date" value={formData.moveInDate} onChange={handleChange} className="w-full p-2 border rounded-md" required title="Move-In Date" />
              </div>
              <div className="col-span-2 md:col-span-2">
                  <label className="text-xs text-gray-700">Applicant Primary Email Address (for myampcg.online &amp; notifications)</label>
                  <input name="email" type="email" value={formData.email || ''} onChange={handleChange} placeholder="applicant@example.com" className="w-full p-2 border rounded-md" />
              </div>
            </div>
          </fieldset>
          
          <fieldset className="bg-white p-4 rounded-lg shadow-sm border">
              <legend className="text-lg font-bold text-gray-700 px-2">Part I: Development Data</legend>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2">
                  <div className="md:col-span-2">
                      <label className="text-xs text-gray-700">Property Name*</label>
                      <input
                          list="properties-list"
                          name="propertyName"
                          value={formData.propertyName}
                          onChange={handlePropertyChange}
                          className="w-full p-2 border rounded-md bg-white"
                          required
                          placeholder="Select or type property name..."/>
                      <datalist id="properties-list">
                          {properties.map(p => <option key={p.id} value={p.name} />)}
                          <option value="TBD" />
                      </datalist>
                  </div>
                  <input name="county" value={formData.county} onChange={handleChange} placeholder="County" className="p-2 border rounded-md" />
                  <input name="bin" value={formData.bin} onChange={handleChange} placeholder="BIN #" className="p-2 border rounded-md" />
                  <input name="unitNumber" value={formData.unitNumber} onChange={handleChange} placeholder="Unit #*" className="p-2 border rounded-md" required />
                  <input name="bedrooms" value={formData.bedrooms} onChange={handleChange} placeholder="# Bedrooms" className="p-2 border rounded-md" />
                  <input name="cmts" value={formData.cmts} onChange={handleChange} placeholder="CMTS #" className="p-2 border rounded-md" />
                  <div className="md:col-span-4">
                      <label className="text-xs text-gray-700">Address</label>
                      {(() => {
                        const mappedPropWithAddress = !!(formData.propertyId && properties.some(p => p.id === formData.propertyId && p.address));
                        return (
                          <input
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="Street Address, City, State, ZIP"
                            className={`w-full p-2 border rounded-md ${mappedPropWithAddress ? 'bg-gray-100' : 'bg-white'}`}
                            readOnly={mappedPropWithAddress}
                          />
                        );
                      })()}
                  </div>
              </div>
          </fieldset>
  
          <fieldset className="bg-white p-4 rounded-lg shadow-sm border">
              <legend className="text-lg font-bold text-gray-700 px-2">Part II & IX: Household & Demographics</legend>
              <div className="space-y-3 mt-2">
                  {formData.householdMembers.map((member, index) => (
                      <div key={member.id} className="p-3 border rounded-md bg-gray-50 relative">
                          <p className="font-semibold mb-2">Household Member #{index + 1}</p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <input value={member.lastName} onChange={e => updateMember(member.id, 'lastName', e.target.value)} placeholder="Last Name*" required className="p-2 border rounded-md" />
                              <input value={member.firstName} onChange={e => updateMember(member.id, 'firstName', e.target.value)} placeholder="First Name & M.I.*" required className="p-2 border rounded-md" />
                              <input value={member.relationship} onChange={e => updateMember(member.id, 'relationship', e.target.value)} placeholder="e.g., Spouse, Child" required disabled={index === 0} className="p-2 border rounded-md bg-white disabled:bg-gray-200" />
                              <input type="date" value={member.dob} onChange={e => updateMember(member.id, 'dob', e.target.value)} className="p-2 border rounded-md" title="Date of Birth" />
                              <select value={member.studentStatus} onChange={e => updateMember(member.id, 'studentStatus', e.target.value as 'NA'|'FT'|'PT')} className="p-2 border rounded-md bg-white"><option value="NA">Not a Student</option><option value="FT">Full-Time Student</option><option value="PT">Part-Time Student</option></select>
                              <input value={member.ssnLastFour} onChange={e => updateMember(member.id, 'ssnLastFour', e.target.value.replace(/\D/g, ''))} maxLength={4} placeholder="Last 4 SSN" className="p-2 border rounded-md" />
                              <input type="email" value={member.email || ''} onChange={e => updateMember(member.id, 'email', e.target.value)} placeholder="Member Email Address (optional)" className="p-2 border rounded-md" />
                              <select value={member.sex} onChange={e => updateMember(member.id, 'sex', e.target.value as 'M'|'F'|'')} className="p-2 border rounded-md bg-white"><option value="">Sex</option><option value="M">Male</option><option value="F">Female</option></select>
                              <select value={member.ethnicity} onChange={e => updateMember(member.id, 'ethnicity', e.target.value as '1'|'2'|'3'|'')} className="p-2 border rounded-md bg-white"><option value="">Ethnicity</option><option value="1">Hispanic</option><option value="2">Not Hispanic</option><option value="3">No response</option></select>
                              <select value={member.disabled} onChange={e => updateMember(member.id, 'disabled', e.target.value as '1'|'2'|'3'|'')} className="p-2 border rounded-md bg-white"><option value="">Disabled</option><option value="1">Yes</option><option value="2">No</option><option value="3">No response</option></select>
                          </div>
                          {index > 0 && <button type="button" onClick={() => removeMember(member.id)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 font-bold text-lg">&times;</button>}
                      </div>
                  ))}
              </div>
              <button type="button" onClick={addMember} className="mt-3 text-sm py-1 px-3 bg-gray-200 rounded-md hover:bg-gray-300">+ Add Household Member</button>
          </fieldset>
  
          <fieldset className="bg-white p-4 rounded-lg shadow-sm border">
              <legend className="text-lg font-bold text-gray-700 px-2">Part III: Gross Annual Income</legend>
              {formData.incomes.map(income => {
                  const member = formData.householdMembers.find(m => m.id === income.memberId);
                  const hasWorksheet = !!formData.incomeWorksheets?.find(ws => ws.memberId === income.memberId);
                  return (
                      <div key={income.memberId} className="p-3 border rounded-md mb-3 bg-gray-50">
                          <div className="flex justify-between items-center mb-2">
                              <p className="font-semibold">{member?.firstName} {member?.lastName}</p>
                              <button type="button" onClick={() => member && setWorksheetForMember(member)} className={`text-sm py-1 px-3 rounded-md ${hasWorksheet ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'} hover:opacity-80`}>
                                  {hasWorksheet ? 'Edit Worksheet' : 'Calculate Income'}
                              </button>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div><label className="text-xs text-gray-700">(A) Employment/Wages</label><input type="number" step="0.01" value={income.employmentWages} onChange={e => updateIncome(income.memberId, 'employmentWages', parseFloat(e.target.value) || 0)} className="w-full p-2 border rounded-md" disabled={hasWorksheet} /></div>
                              <div><label className="text-xs text-gray-700">(B) Soc. Security/Pensions</label><input type="number" step="0.01" value={income.socSecurityPensions} onChange={e => updateIncome(income.memberId, 'socSecurityPensions', parseFloat(e.target.value) || 0)} className="w-full p-2 border rounded-md" disabled={hasWorksheet} /></div>
                              <div><label className="text-xs text-gray-700">(C) Public Assistance</label><input type="number" step="0.01" value={income.publicAssistance} onChange={e => updateIncome(income.memberId, 'publicAssistance', parseFloat(e.target.value) || 0)} className="w-full p-2 border rounded-md" disabled={hasWorksheet} /></div>
                              <div><label className="text-xs text-gray-700">(D) Other Income</label><input type="number" step="0.01" value={income.otherIncome} onChange={e => updateIncome(income.memberId, 'otherIncome', parseFloat(e.target.value) || 0)} className="w-full p-2 border rounded-md" disabled={hasWorksheet} /></div>
                          </div>
                          {hasWorksheet && <p className="text-xs text-blue-600 mt-1 italic">Income is calculated from the worksheet. Edit using the button above.</p>}
                      </div>
                  )
              })}
          </fieldset>
  
          <fieldset className="bg-white p-4 rounded-lg shadow-sm border">
              <legend className="text-lg font-bold text-gray-700 px-2">Part IV: Income From Assets</legend>
              {formData.householdMembers.map(member => (
                  <div key={member.id} className="p-3 border rounded-md mb-3 bg-gray-50">
                      <p className="font-semibold mb-2">{member.firstName} {member.lastName}'s Assets</p>
                      {formData.assets.filter(a => a.memberId === member.id).map(asset => (
                          <div key={asset.id} className="grid grid-cols-6 gap-x-2 gap-y-1 items-start p-2 border rounded bg-white mb-2 relative pr-8">
                              <div className="col-span-6 sm:col-span-2">
                                  <label className="text-xs font-medium text-gray-700 block">(F) Type of Asset</label>
                                  <input value={asset.type} onChange={e => updateAsset(asset.id, 'type', e.target.value)} placeholder="e.g., Checking Account" className="p-2 border rounded-md w-full" />
                              </div>
                              <div className="col-span-3 sm:col-span-1">
                                  <label className="text-xs font-medium text-gray-700 block">(I) Cash Value</label>
                                  <input value={asset.cashValue} onChange={e => updateAsset(asset.id, 'cashValue', parseFloat(e.target.value) || 0)} type="number" step="0.01" placeholder="$0.00" className="p-2 border rounded-md w-full" />
                              </div>
                              <div className="col-span-3 sm:col-span-1">
                                  <label className="text-xs font-medium text-gray-700 block" title="Annual Income % (e.g., 0.02 for 2%)">(J) A/I %</label>
                                  <input value={asset.ai} onChange={e => updateAsset(asset.id, 'ai', parseFloat(e.target.value) || 0)} type="number" step="0.01" placeholder="e.g. 0.02" className="p-2 border rounded-md w-full" />
                              </div>
                              <div className="col-span-3 sm:col-span-1">
                                  <label className="text-xs font-medium text-gray-700 block" title="Current or Disposed">(G) C/D</label>
                                  <select value={asset.cd} onChange={e => updateAsset(asset.id, 'cd', e.target.value as 'C' | 'D' | '')} className="p-2 border rounded-md bg-white w-full">
                                      <option value="">Select</option>
                                      <option value="C">Current</option>
                                      <option value="D">Disposed</option>
                                  </select>
                              </div>
                              <div className="col-span-3 sm:col-span-1">
                                  <label className="text-xs font-medium text-gray-700 block" title="Necessary or Retained">(H) N/R</label>
                                  <select value={asset.nr} onChange={e => updateAsset(asset.id, 'nr', e.target.value as 'N' | 'R' | '')} className="p-2 border rounded-md bg-white w-full">
                                      <option value="">Select</option>
                                      <option value="N">Necessary</option>
                                      <option value="R">Retained</option>
                                  </select>
                              </div>
                              <button type="button" onClick={() => removeAsset(asset.id)} className="absolute top-1 right-1 text-red-500 hover:text-red-700 font-bold text-xl p-1 leading-none">&times;</button>
                          </div>
                      ))}
                      <button type="button" onClick={() => addAsset(member.id)} className="text-xs py-1 px-2 bg-gray-200 rounded-md hover:bg-gray-300">+ Add Asset for {member.firstName}</button>
                  </div>
              ))}
              <div>
                  <label className="block text-sm font-medium text-gray-700">(L) Total Non-Necessary Personal Property</label>
                  <input name="totalNonNecessaryPersonalProperty" value={formData.totalNonNecessaryPersonalProperty} onChange={handleChange} type="number" step="0.01" placeholder="e.g., Jewelry, Art" className="mt-1 w-full max-w-xs p-2 border rounded-md" />
                  <p className="text-xs text-gray-700 mt-1 max-w-xs">Enter the total cash value of items like jewelry, art, or antiques that are not held for investment and not listed as assets above.</p>
              </div>
          </fieldset>
  
          <footer className="p-4 bg-gray-50 border-t -m-6 mt-6 flex justify-end gap-4 flex-shrink-0">
            <button type="button" onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
            <button type="submit" disabled={!allCorrectionsComplete} className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:bg-gray-400">Generate & Preview TIC</button>
          </footer>
        </form>
      </div>
    </>
  );
};

export default LihtcTicForm;
