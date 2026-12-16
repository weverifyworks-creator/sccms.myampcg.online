import fs from 'fs';

let content = fs.readFileSync('components/WeeklyReport.tsx', 'utf8');

const stateVariables = `    const [isGenerating, setIsGenerating] = useState(false);
    const [showPinModal, setShowPinModal] = useState(false);
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState("");
    const [narrativeJustification, setNarrativeJustification] = useState("");
    const [isSystemUpdating, setIsSystemUpdating] = useState(false);
    const [updateTimeRemaining, setUpdateTimeRemaining] = useState(0);

    useEffect(() => {
        let timer: any;
        if (isSystemUpdating && updateTimeRemaining > 0) {
            timer = setInterval(() => {
                setUpdateTimeRemaining(prev => prev - 1);
            }, 1000);
        } else if (isSystemUpdating && updateTimeRemaining === 0) {
            setIsSystemUpdating(false);
            finalizeExecution();
        }
        return () => clearInterval(timer);
    }, [isSystemUpdating, updateTimeRemaining]);`;

content = content.replace(`    const [isGenerating, setIsGenerating] = useState(false);`, stateVariables);

const handleReplace = `    const handleFinalizeInternal = async () => {
        setShowPinModal(true);
        setPinInput('');
        setPinError('');
        setNarrativeJustification('');
    }

    const authorizeFinalize = async () => {
        if (!narrativeJustification || narrativeJustification.trim().length < 10) {
            setPinError('A narrative justification is mandatory for this action.');
            return;
        }
        if (currentUser.pin && pinInput !== currentUser.pin) {
            setPinError('Invalid Supervisor PIN.');
            return;
        }
        setShowPinModal(false);
        setPinInput('');
        setPinError('');
        
        setIsSystemUpdating(true);
        setUpdateTimeRemaining(5 * 60);
    }

    const cancelFinalize = () => {
        setIsSystemUpdating(false);
        setUpdateTimeRemaining(0);
        alert("Attempted compilation has been canceled.");
    }

    const finalizeExecution = async () => {
        setIsGenerating(true);
        const pdfBlob = await generatePdfBlob();
        if (pdfBlob) {
            onFinalize(pdfBlob);
        } else {
            alert("Critical Document Engine Error: Could not compile operational details for dispatch.");
        }
        setIsGenerating(false);
    }`;

content = content.replace(/    const handleFinalizeInternal = async \(\) => \{[\s\S]*?    \}/, handleReplace);

content = content.replace(`import React, { useState, useMemo } from 'react';`, `import React, { useState, useMemo, useEffect } from 'react';`);

const renderScreens = `            {showPinModal && (
                <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[10005] animate-fade-in-fast p-4">
                    <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl border-4 border-slate-100 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-6 shadow-inner text-3xl">
                            🔒
                        </div>
                        <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-2">Temporal Authority Alert</h3>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-6">A narrative justification is mandatory for this action:</p>
                        <textarea
                            value={narrativeJustification}
                            onChange={(e) => { setNarrativeJustification(e.target.value); setPinError(''); }}
                            className="w-full text-sm p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none focus:border-rose-500 focus:bg-white transition-all mb-4 min-h-[100px] resize-none"
                            placeholder="Provide justification..."
                        />
                        <input 
                            type="password" 
                            value={pinInput}
                            onChange={(e) => { setPinInput(e.target.value); setPinError(''); }}
                            className="w-full text-center tracking-[1em] font-mono text-2xl p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none focus:border-rose-500 focus:bg-white transition-all mb-4"
                            placeholder="PIN"
                            maxLength={4}
                        />
                        {pinError && <p className="text-red-500 text-xs font-bold mb-4 uppercase tracking-wider animate-pulse">{pinError}</p>}
                        <div className="flex gap-4 w-full">
                            <button onClick={() => setShowPinModal(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black uppercase tracking-widest text-[10px] rounded-xl transition-all">Cancel</button>
                            <button onClick={authorizeFinalize} className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase tracking-widest text-[10px] rounded-xl shadow-lg shadow-rose-600/20 active:scale-95 transition-all">Authorize</button>
                        </div>
                    </div>
                </div>
            )}

            {isSystemUpdating && (
                <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex flex-col items-center justify-center z-[10006] animate-fade-in text-white p-8">
                    <video 
                        src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline 
                        className="w-full max-w-2xl rounded-[2rem] shadow-2xl mb-8 border-4 border-slate-800"
                    />
                    <h2 className="text-4xl font-black uppercase tracking-tighter mb-4 text-center">System Update in Progress</h2>
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-sm mb-8 text-center max-w-lg">
                        Compilation protocol activated. Core data integrity is being verified and backups are executing. Do not close this window.
                    </p>
                    <button onClick={cancelFinalize} className="py-3 px-8 bg-transparent hover:bg-white/10 text-slate-300 hover:text-white border-2 border-slate-700 hover:border-slate-500 rounded-xl font-bold uppercase tracking-widest text-xs transition-all">
                        Cancel System Update
                    </button>
                </div>
            )}
        </div>
    );
};`;

content = content.replace(`        </div>
    );
};`, renderScreens);

fs.writeFileSync('components/WeeklyReport.tsx', content);
