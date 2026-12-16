
import React, { useState } from 'react';
import { CaseDetails, MotionRequest } from '../types';

interface Props {
  caseDetails: CaseDetails;
  setCaseDetails: React.Dispatch<React.SetStateAction<CaseDetails>>;
  motionRequest: MotionRequest;
  setMotionRequest: React.Dispatch<React.SetStateAction<MotionRequest>>;
  onDraft: () => void;
  isLoading: boolean;
}

export const MotionForm: React.FC<Props> = ({ 
  caseDetails, setCaseDetails, motionRequest, setMotionRequest, onDraft, isLoading 
}) => {
  const [courtOptions, setCourtOptions] = useState<string[]>([
    "Harris County District Courts",
    "Harris County Justice of the Peace Court",
    "U.S. District Court, Southern District of NY",
    "U.S. District Court, Northern District of TX",
    "U.S. Court of Appeals for the Fifth Circuit",
    "Supreme Court of Texas",
    "Los Angeles Superior Court",
    "Cook County Circuit Court"
  ]);
  const [isAddingCourt, setIsAddingCourt] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");

  const updateCase = (key: keyof CaseDetails, value: string) => {
    setCaseDetails(prev => ({ ...prev, [key]: value }));
  };

  const updateRequest = (key: keyof MotionRequest, value: any) => {
    setMotionRequest(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Court Location</label>
          <div className="flex gap-2">
            {!isAddingCourt ? (
              <>
                <select 
                  className="flex-1 px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm bg-white"
                  value={caseDetails.courtName}
                  onChange={(e) => updateCase('courtName', e.target.value)}
                >
                  <option value="" disabled>Select a Court Location...</option>
                  {courtOptions.map((court, i) => (
                    <option key={i} value={court}>{court}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setIsAddingCourt(true)}
                  className="px-3 py-2 bg-slate-100 text-indigo-600 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 font-bold text-lg leading-none transition-colors border border-slate-200"
                  title="Add Custom Court"
                >
                  +
                </button>
              </>
            ) : (
              <>
                <input
                  type="text"
                  className="flex-1 px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm"
                  placeholder="Enter new court location..."
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newCourtName.trim();
                    if (trimmed && !courtOptions.includes(trimmed)) {
                      setCourtOptions(prev => [...prev, trimmed]);
                      updateCase('courtName', trimmed);
                    } else if (trimmed && courtOptions.includes(trimmed)) {
                      updateCase('courtName', trimmed);
                    }
                    setIsAddingCourt(false);
                    setNewCourtName('');
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-semibold transition-colors"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCourt(false);
                    setNewCourtName('');
                  }}
                  className="px-3 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Case Number</label>
          <input 
            type="text" 
            placeholder="e.g. 1:23-cv-04567" 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm"
            value={caseDetails.caseNumber}
            onChange={(e) => updateCase('caseNumber', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Jurisdiction</label>
          <input 
            type="text" 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm"
            value={caseDetails.jurisdiction}
            onChange={(e) => updateCase('jurisdiction', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Plaintiff</label>
          <input 
            type="text" 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm"
            value={caseDetails.plaintiff}
            onChange={(e) => updateCase('plaintiff', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Defendant</label>
          <input 
            type="text" 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm"
            value={caseDetails.defendant}
            onChange={(e) => updateCase('defendant', e.target.value)}
          />
        </div>
      </div>

      <div className="h-px bg-slate-100" />

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
            {motionRequest.motionType === 'Proposed Order' ? 'Type of Document' : 'Type of Filing'}
          </label>
          <input 
            type="text"
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm bg-white"
            placeholder="e.g. Motion to Dismiss, Proposed Order, custom..."
            value={motionRequest.motionType}
            onChange={(e) => updateRequest('motionType', e.target.value)}
            list="filing-types"
          />
          <datalist id="filing-types">
            <option value="Motion to Dismiss" />
            <option value="Motion for Summary Judgment" />
            <option value="Motion to Reinstate" />
            <option value="Motion to Set Aside Default Judgment" />
            <option value="Motion for Continuance" />
            <option value="Motion for Discovery" />
            <option value="Motion in Limine" />
            <option value="Writ of Certiorari" />
            <option value="Writ of Mandamus" />
            <option value="Writ of Habeas Corpus" />
            <option value="Proposed Order" />
            <option value="Affidavit" />
          </datalist>
        </div>

        {motionRequest.motionType === 'Affidavit' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Notary Type</label>
              <select 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm bg-white"
                value={motionRequest.notaryType}
                onChange={(e) => updateRequest('notaryType', e.target.value)}
              >
                <option value="None">None</option>
                <option value="Acknowledgement">Acknowledgement</option>
                <option value="Jurat">Jurat</option>
                <option value="Self Certification">Self Certification</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Affidavit Response</label>
              <textarea 
                rows={4}
                placeholder="Enter the sworn response, statements, or facts the affiant is attesting to..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.affidavitResponse}
                onChange={(e) => updateRequest('affidavitResponse', e.target.value)}
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Filing Designation</label>
          <select 
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm bg-white"
            value={motionRequest.designation}
            onChange={(e) => updateRequest('designation', e.target.value)}
          >
            <option>Original Filing</option>
            <option>Amended Filing</option>
            <option>Appeal</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Attach Existing Documents</label>
          <div className="flex items-center gap-3">
             <input 
               type="file" 
               multiple
               accept=".pdf,.txt,.doc,.docx" 
               className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
               onChange={async (e) => {
                 const files = e.target.files;
                 if (!files || files.length === 0) return;
                 
                 const newDocs: Array<{base64Data: string; mimeType: string; name: string}> = [];
                 
                 for (let i = 0; i < files.length; i++) {
                   const file = files[i];
                   const reader = new FileReader();
                   const docPromise = new Promise<void>((resolve) => {
                     reader.onloadend = () => {
                       const base64String = (reader.result as string).split(',')[1];
                       newDocs.push({
                         base64Data: base64String,
                         mimeType: file.type || 'application/octet-stream',
                         name: file.name
                       });
                       resolve();
                     };
                   });
                   reader.readAsDataURL(file);
                   await docPromise;
                 }
                 
                 const existingDocs = motionRequest.attachedDocuments || [];
                 updateRequest('attachedDocuments', [...existingDocs, ...newDocs]);
               }}
             />
          </div>
          {motionRequest.attachedDocuments && motionRequest.attachedDocuments.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {motionRequest.attachedDocuments.map((doc, idx) => (
                <div key={idx} className="flex justify-between items-center bg-indigo-50 px-3 py-2 rounded border border-indigo-100">
                  <span className="text-xs text-indigo-700 font-medium truncate max-w-[200px]" title={doc.name}>
                    {doc.name}
                  </span>
                  <button 
                    onClick={() => {
                      const updated = [...motionRequest.attachedDocuments!];
                      updated.splice(idx, 1);
                      updateRequest('attachedDocuments', updated.length > 0 ? updated : []);
                    }} 
                    className="text-red-500 hover:text-red-700 text-xs font-bold transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {motionRequest.motionType === 'Proposed Order' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Basis for Order</label>
              <textarea 
                rows={3}
                placeholder="e.g. Based on the Plaintiff's Motion to Dismiss..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.legalBasis}
                onChange={(e) => updateRequest('legalBasis', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Ordered Relief</label>
              <textarea 
                rows={3}
                placeholder="e.g. The Motion to Dismiss is GRANTED. The case is dismissed with prejudice..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.requestedRelief}
                onChange={(e) => updateRequest('requestedRelief', e.target.value)}
              />
            </div>
          </>
        )}

        {motionRequest.motionType !== 'Affidavit' && motionRequest.motionType !== 'Proposed Order' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Legal Basis / Arguments</label>
              <textarea 
                rows={3}
                placeholder="e.g. Failure to state a claim under Rule 12(b)(6). Lack of personal jurisdiction..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.legalBasis}
                onChange={(e) => updateRequest('legalBasis', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Key Facts</label>
              <textarea 
                rows={3}
                placeholder="Describe the relevant factual background..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.facts}
                onChange={(e) => updateRequest('facts', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Requested Relief</label>
              <textarea 
                rows={3}
                placeholder="e.g. Plaintiff requests that the Court dismiss Defendant's Counterclaim..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-sm resize-none"
                value={motionRequest.requestedRelief}
                onChange={(e) => updateRequest('requestedRelief', e.target.value)}
              />
            </div>
          </>
        )}

        <div className="flex items-center gap-2">
          <input 
            type="checkbox" 
            id="includeResearch" 
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            checked={motionRequest.includeResearch}
            onChange={(e) => updateRequest('includeResearch', e.target.checked)}
          />
          <label htmlFor="includeResearch" className="text-sm text-slate-600 cursor-pointer">
            Include Google Search grounding for latest case law & statutes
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
            Drafting Motion...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l4 4v10a2 2 0 01-2 2z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 2v4a2 2 0 002 2h4" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 8h10M7 12h10M7 16h10" />
            </svg>
            Generate Motion Draft
          </>
        )}
      </button>
    </div>
  );
};
