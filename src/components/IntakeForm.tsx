import React, { useState } from 'react';
import { GrantApplication } from '../types';
import { X } from 'lucide-react';

interface IntakeFormProps {
  onSubmit: (app: Partial<GrantApplication>) => void;
  onCancel: () => void;
}

export function IntakeForm({ onSubmit, onCancel }: IntakeFormProps) {
  const [formData, setFormData] = useState({
    applicantName: '',
    uei: 'CDBG00000001',
    grantType: 'CDBG' as GrantApplication['grantType'],
    amount: '',
    clientName: '',
    clientId: '',
    caseManager: 'admin@myampcaps.com',
    householdSize: '',
    adultsAtEntry: '',
    programEntryDate: '',
    programExitDate: '',
    enrollmentPacketFile: '',
  });

  const handleGrantTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const type = e.target.value as any;
    const ueiMap: Record<string, string> = {
      CDBG: 'CDBG00000001',
      HOME: 'HOME00000002',
      ESG: 'ESGG00000003',
      HOPWA: 'HOPW00000004',
      EA: 'EAAA00000005',
    };
    setFormData({ ...formData, grantType: type, uei: ueiMap[type] || '' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submissionData: Partial<GrantApplication> = {
      applicantName: formData.applicantName,
      uei: formData.uei,
      grantType: formData.grantType,
      amount: Number(formData.amount),
      clientName: formData.clientName,
      clientId: formData.clientId,
      caseManager: formData.caseManager,
      householdSize: formData.householdSize ? Number(formData.householdSize) : undefined,
      adultsAtEntry: formData.adultsAtEntry ? Number(formData.adultsAtEntry) : undefined,
      programEntryDate: formData.programEntryDate,
      programExitDate: formData.programExitDate,
      enrollmentPacketFile: formData.enrollmentPacketFile,
    };

    onSubmit(submissionData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
          <h2 className="text-xl font-semibold text-gray-800">New Grant Intake</h2>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Household / Applicant Name
              </label>
            <input
              type="text"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={formData.applicantName}
              onChange={(e) => setFormData({ ...formData, applicantName: e.target.value })}
              placeholder="e.g. City of Springfield"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Unique Entity ID (UEI)
            </label>
            <input
              type="text"
              required
              pattern="[A-Z0-9]{12}"
              title="12-character alphanumeric UEI"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase"
              value={formData.uei}
              onChange={(e) => setFormData({ ...formData, uei: e.target.value.toUpperCase() })}
              placeholder="12-character alphanumeric"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Grant Type
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={formData.grantType}
              onChange={handleGrantTypeChange}
            >
              <option value="CDBG">CDBG (Community Development Block Grant)</option>
              <option value="HOME">HOME (Investment Partnerships Program)</option>
              <option value="ESG">ESG (Emergency Solutions Grants)</option>
              <option value="HOPWA">HOPWA (Housing Opportunities for Persons With AIDS)</option>
              <option value="EA">EA (Emergency Assistance Funds)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Requested Amount ($)
            </label>
            <input
              type="number"
              required
              min="0"
              step="1000"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="e.g. 500000"
            />
          </div>

          <div className="pt-4 mt-4 border-t border-gray-100 space-y-4">
              <h3 className="text-sm font-medium text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                Household Program Enrollment Details
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    placeholder="First Middle Last"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Client ID/File Number
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.clientId}
                    onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Housing Case Manager
                  </label>
                  <input
                    type="text"
                    disabled
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 text-gray-500"
                    value={formData.caseManager}
                    onChange={(e) => setFormData({ ...formData, caseManager: e.target.value })}
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Household Size at Entry
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.householdSize}
                    onChange={(e) => setFormData({ ...formData, householdSize: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Adults at Entry
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.adultsAtEntry}
                    onChange={(e) => setFormData({ ...formData, adultsAtEntry: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Program Entry Date
                  </label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.programEntryDate}
                    onChange={(e) => setFormData({ ...formData, programEntryDate: e.target.value })}
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Program Exit Date
                  </label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.programExitDate}
                    onChange={(e) => setFormData({ ...formData, programExitDate: e.target.value })}
                  />
                </div>
                
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Enrollment Packet (PDF)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setFormData({ ...formData, enrollmentPacketFile: e.target.files[0].name });
                      }
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end space-x-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Submit Intake
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
