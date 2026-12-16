
import React, { useState } from 'react';
import { Header } from './components/Header';
import { MotionForm } from './components/MotionForm';
import { BusinessForm } from './components/BusinessForm';
import { MotionPreview } from './components/MotionPreview';
import { HistorySidebar } from './components/HistorySidebar';
import { draftMotion, draftBusinessArticle } from './services/geminiService';
import { CaseDetails, MotionRequest, BusinessFormationRequest, DraftedMotion, DraftingMode } from './types';

function App() {
  const [mode, setMode] = useState<DraftingMode>('MOTION');
  
  // Motion State
  const [caseDetails, setCaseDetails] = useState<CaseDetails>({
    courtName: '', caseNumber: '', plaintiff: '', defendant: '', jurisdiction: 'United States Federal Court'
  });
  const [motionRequest, setMotionRequest] = useState<MotionRequest>({
    motionType: 'Motion to Dismiss', 
    designation: 'Original Filing', 
    legalBasis: '', 
    facts: '', 
    requestedRelief: '', 
    includeResearch: true,
    affidavitResponse: '',
    notaryType: 'None',
    attachedDocuments: []
  });

  // Business State
  const [businessRequest, setBusinessRequest] = useState<BusinessFormationRequest>({
    entityType: 'Limited Liability Company (LLC)',
    companyName: '',
    formationState: 'Delaware',
    registeredAgent: '',
    businessPurpose: 'Any lawful purpose.',
    managementType: 'Member-managed',
    includeResearch: true
  });

  const [currentDraft, setCurrentDraft] = useState<DraftedMotion | null>(null);
  const [history, setHistory] = useState<DraftedMotion[]>([]);
  const [isDrafting, setIsDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrafting = async () => {
    setIsDrafting(true);
    setError(null);
    try {
      const result = mode === 'MOTION' 
        ? await draftMotion(caseDetails, motionRequest)
        : await draftBusinessArticle(businessRequest);
      
      const newDraft: DraftedMotion = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        content: result.text,
        type: mode === 'MOTION' ? motionRequest.motionType : businessRequest.entityType,
        designation: mode === 'MOTION' ? motionRequest.designation : undefined,
        notaryType: mode === 'MOTION' ? motionRequest.notaryType : undefined,
        sources: result.sources
      };
      setCurrentDraft(newDraft);
      setHistory(prev => [newDraft, ...prev]);
    } catch (err: any) {
      setError(err.message || 'An error occurred during drafting.');
    } finally {
      setIsDrafting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8 overflow-hidden">
        <div className="w-full lg:w-2/5 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex bg-slate-100 p-1 rounded-lg mb-6">
              <button 
                onClick={() => setMode('MOTION')}
                className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${mode === 'MOTION' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                COURT MOTION
              </button>
              <button 
                onClick={() => setMode('BUSINESS')}
                className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${mode === 'BUSINESS' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                BUSINESS FORMATION
              </button>
            </div>

            <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {mode === 'MOTION' ? 'Litigation Details' : 'Formation Details'}
            </h2>
            
            {mode === 'MOTION' ? (
              <MotionForm 
                caseDetails={caseDetails} setCaseDetails={setCaseDetails}
                motionRequest={motionRequest} setMotionRequest={setMotionRequest}
                onDraft={handleDrafting} isLoading={isDrafting}
              />
            ) : (
              <BusinessForm 
                request={businessRequest} setRequest={setBusinessRequest}
                onDraft={handleDrafting} isLoading={isDrafting}
              />
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex flex-col gap-3">
                <span>{error}</span>
                {(error.includes('429') || error.includes('quota') || error.includes('RESOURCE_EXHAUSTED')) && (
                  <button 
                    onClick={async () => {
                      if (window.aistudio && window.aistudio.openSelectKey) {
                        try {
                          await window.aistudio.openSelectKey();
                          setError(null); // Clear error allowing them to try again immediately
                        } catch(e) {
                          console.error("Failed to open key selection dialog", e);
                        }
                      }
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-xs font-bold rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 w-full sm:w-auto self-start"
                  >
                    Configure Your Own Gemini API Key
                  </button>
                )}
              </div>
            )}
          </div>

          <HistorySidebar history={history} onSelect={setCurrentDraft} activeId={currentDraft?.id} />
        </div>

        <div className="w-full lg:w-3/5 flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <MotionPreview draft={currentDraft} isLoading={isDrafting} caseDetails={mode === 'MOTION' ? caseDetails : undefined} />
        </div>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-4 px-6 text-center text-xs">
        JurisDraft AI is for drafting assistance only. Review all filings with counsel.
      </footer>
    </div>
  );
}

export default App;
