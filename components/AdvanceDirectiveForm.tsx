
import React, { useState } from 'react';
import { AdvanceDirectiveFormData } from '../types';

interface AdvanceDirectiveFormProps {
  onClose: () => void;
  onComplete: (data: AdvanceDirectiveFormData) => void;
}

const initialFormData: AdvanceDirectiveFormData = {
    name: '', principalEmail: '', address: '', primaryAgentName: '', primaryAgentAddress: '',
    primaryAgentHomePhone: '', primaryAgentOtherPhone: '', firstAltName: '', firstAltAddress: '',
    firstAltHomePhone: '', firstAltOtherPhone: '', secondAltName: '', secondAltAddress: '',
    secondAltHomePhone: '', secondAltOtherPhone: '', agentAuthority: '', hipaaAuth: '',
    agentLimits: '', nomineeName: '', nomineeAddress: '', nomineeHomePhone: '', nomineeOtherPhone: '',
    terminalLifeSupport: '', terminalNutrition: '', unconsciousLifeSupport: '', unconsciousNutrition: '',
    painRelief: '', otherWishes: '', organDonation: '', finalArrangements: '',
    finalArrangementsText: '', physicianName: '', clinicName: '', physicianAddress: '',
};

const FormSection: React.FC<{ title: string; children: React.ReactNode; description?: string }> = ({ title, description, children }) => (
    <div className="bg-white p-6 rounded-lg shadow-md border">
        <h2 className="text-xl font-bold text-gray-800 mb-2 pb-2 border-b">{title}</h2>
        {description && <p className="text-sm text-gray-600 mb-4">{description}</p>}
        {children}
    </div>
);

const LabeledInput: React.FC<{ name: keyof AdvanceDirectiveFormData, label: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, required?: boolean, type?: string, placeholder?: string }> = ({ name, label, value, onChange, required, type, placeholder }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}{required && '*'}</label>
        <input type={type || 'text'} name={name} value={value} onChange={onChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" required={required} placeholder={placeholder} />
    </div>
);

const AdvanceDirectiveForm: React.FC<AdvanceDirectiveFormProps> = ({ onClose, onComplete }) => {
  const [formData, setFormData] = useState<AdvanceDirectiveFormData>(initialFormData);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(formData);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-blue-800 max-h-[90vh] flex flex-col">
        <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
            <h1 className="text-2xl font-bold text-gray-800">Advance Health Care Directive</h1>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 bg-gray-100 space-y-6">
            <FormSection title="Part 1: Principal Information">
                <div className="grid md:grid-cols-2 gap-4">
                    <LabeledInput name="name" label="Full Legal Name" value={formData.name} onChange={handleChange} required />
                    <LabeledInput name="principalEmail" label="Email Address" value={formData.principalEmail} onChange={handleChange} required type="email" />
                    <div className="md:col-span-2">
                        <LabeledInput name="address" label="Address" value={formData.address} onChange={handleChange} required />
                    </div>
                </div>
            </FormSection>

            <FormSection title="Part 2: Health Care Agent (Power of Attorney)">
                <h3 className="text-lg font-semibold text-gray-800">Primary Agent</h3>
                <div className="grid md:grid-cols-2 gap-4 mt-2">
                    <LabeledInput name="primaryAgentName" label="Name" value={formData.primaryAgentName} onChange={handleChange} required />
                    <LabeledInput name="primaryAgentAddress" label="Address" value={formData.primaryAgentAddress} onChange={handleChange} required />
                </div>
                
                <h3 className="text-lg font-semibold text-gray-800 mt-6">First Alternate Agent</h3>
                 <div className="grid md:grid-cols-2 gap-4 mt-2">
                    <LabeledInput name="firstAltName" label="Name" value={formData.firstAltName} onChange={handleChange} />
                    <LabeledInput name="firstAltAddress" label="Address" value={formData.firstAltAddress} onChange={handleChange} />
                </div>

                <h3 className="text-lg font-semibold text-gray-800 mt-6">Second Alternate Agent</h3>
                <div className="grid md:grid-cols-2 gap-4 mt-2">
                    <LabeledInput name="secondAltName" label="Name" value={formData.secondAltName} onChange={handleChange} />
                    <LabeledInput name="secondAltAddress" label="Address" value={formData.secondAltAddress} onChange={handleChange} />
                </div>
            </FormSection>
            
            <FormSection title="Part 5: Health Care Wishes (Living Will)">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Terminal Condition - Life Support</label>
                        <select name="terminalLifeSupport" value={formData.terminalLifeSupport} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                            <option value="">-- Select an option --</option>
                            <option value="yes">Yes, I want life support.</option>
                            <option value="no">No, I do not want life support.</option>
                            <option value="agent">I want my Agent to decide.</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Terminal Condition - Nutrition/Hydration</label>
                        <select name="terminalNutrition" value={formData.terminalNutrition} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                           <option value="">-- Select an option --</option>
                            <option value="yes">Yes, I want nutrition/hydration.</option>
                            <option value="no">No, I do not want nutrition/hydration.</option>
                            <option value="agent">I want my Agent to decide.</option>
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Permanent Unconscious State - Life Support</label>
                        <select name="unconsciousLifeSupport" value={formData.unconsciousLifeSupport} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                           <option value="">-- Select an option --</option>
                            <option value="yes">Yes, I want life support.</option>
                            <option value="no">No, I do not want life support.</option>
                            <option value="agent">I want my Agent to decide.</option>
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Permanent Unconscious State - Nutrition/Hydration</label>
                        <select name="unconsciousNutrition" value={formData.unconsciousNutrition} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                           <option value="">-- Select an option --</option>
                            <option value="yes">Yes, I want nutrition/hydration.</option>
                            <option value="no">No, I do not want nutrition/hydration.</option>
                            <option value="agent">I want my Agent to decide.</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Other Wishes / Pain Relief</label>
                        <textarea name="otherWishes" value={formData.otherWishes} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                    </div>
                </div>
            </FormSection>

             <FormSection title="Part 6: After Death Decisions">
                 <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Organ Donation</label>
                        <select name="organDonation" value={formData.organDonation} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                            <option value="">-- Select an option --</option>
                            <option value="yes">Yes, I consent to organ donation.</option>
                            <option value="no">No, I do not consent.</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Final Arrangements</label>
                         <select name="finalArrangements" value={formData.finalArrangements} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                            <option value="">-- Select an option --</option>
                            <option value="agent">I want my Agent to decide.</option>
                            <option value="specific">I have specific instructions.</option>
                        </select>
                    </div>
                    {formData.finalArrangements === 'specific' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Specific Instructions</label>
                            <textarea name="finalArrangementsText" value={formData.finalArrangementsText} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                        </div>
                    )}
                 </div>
            </FormSection>

            <div className="pt-5">
                <div className="flex justify-end">
                    <button type="button" onClick={onClose} className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="submit" className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700">Complete & Generate Document</button>
                </div>
            </div>
        </form>
    </div>
  );
};

export default AdvanceDirectiveForm;