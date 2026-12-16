
import React from 'react';
import { BusinessFormationRequest } from '../types';

interface Props {
  request: BusinessFormationRequest;
  setRequest: React.Dispatch<React.SetStateAction<BusinessFormationRequest>>;
  onDraft: () => void;
  isLoading: boolean;
}

export const BusinessForm: React.FC<Props> = ({ request, setRequest, onDraft, isLoading }) => {
  const update = (key: keyof BusinessFormationRequest, value: string | boolean) => {
    setRequest(prev => ({ ...prev, [key]: value }));
  };

  const isCorp = request.entityType.includes('Corp');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Proposed Company Name</label>
          <input 
            type="text" 
            placeholder="e.g. Acme Innovations LLC" 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            value={request.companyName}
            onChange={(e) => update('companyName', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Entity Type</label>
          <select 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
            value={request.entityType}
            onChange={(e) => update('entityType', e.target.value)}
          >
            <option>Limited Liability Company (LLC)</option>
            <option>C-Corporation</option>
            <option>S-Corporation</option>
            <option>Nonprofit Corporation (501c3)</option>
            <option>General Partnership</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Formation State</label>
          <select 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
            value={request.formationState}
            onChange={(e) => update('formationState', e.target.value)}
          >
            <option>Delaware</option>
            <option>Nevada</option>
            <option>Wyoming</option>
            <option>California</option>
            <option>New York</option>
            <option>Texas</option>
            <option>Florida</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Registered Agent</label>
          <input 
            type="text" 
            placeholder="Name and Address of Registered Agent"
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            value={request.registeredAgent}
            onChange={(e) => update('registeredAgent', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Business Purpose</label>
          <textarea 
            rows={2}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm resize-none"
            value={request.businessPurpose}
            onChange={(e) => update('businessPurpose', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Management Structure</label>
          <select 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
            value={request.managementType}
            onChange={(e) => update('managementType', e.target.value)}
          >
            {isCorp ? (
              <>
                <option>Board Managed</option>
                <option>Shareholder Managed</option>
              </>
            ) : (
              <>
                <option>Member-managed</option>
                <option>Manager-managed</option>
              </>
            )}
          </select>
        </div>

        {isCorp && (
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Share Structure (Authorized Shares)</label>
            <input 
              type="text" 
              placeholder="e.g. 10,000,000 shares at $0.0001 par value"
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              value={request.shareDetails}
              onChange={(e) => update('shareDetails', e.target.value)}
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <input 
            type="checkbox" 
            id="bizResearch" 
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            checked={request.includeResearch}
            onChange={(e) => update('includeResearch', e.target.checked)}
          />
          <label htmlFor="bizResearch" className="text-sm text-slate-600 cursor-pointer">
            Validate against latest {request.formationState} statutory requirements
          </label>
        </div>
      </div>

      <button 
        onClick={onDraft}
        disabled={isLoading}
        className={`w-full py-3 rounded-lg font-bold text-white transition-all shadow-md flex items-center justify-center gap-2 ${
          isLoading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98]'
        }`}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Drafting Articles...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 14v3m0-9V7a1 1 0 011-1h6a1 1 0 011 1v1M8 14a1 1 0 011-1h6a1 1 0 011 1v3M8 14H3m13 0h5M3 14l3-3m15 3l-3-3M5 10v10a1 1 0 001 1h12a1 1 0 001-1V10M12 14v4" />
            </svg>
            Generate Articles
          </>
        )}
      </button>
    </div>
  );
};
