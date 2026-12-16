import re

with open('App.tsx', 'r') as f:
    code = f.read()

# Add the render block for showComplianceAdmin
render_block = """
        {showCompliancePin && (
            <CompliancePinModal 
                user={currentUser} 
                onClose={() => setShowCompliancePin(false)}
                onSuccess={() => {
                    setShowCompliancePin(false);
                    setShowComplianceAdmin(true);
                }}
            />
        )}
        {showComplianceAdmin && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1001] flex items-center justify-center p-4 animate-fade-in-fast">
                <ComplianceDashboard
                    documents={state?.lihtcDocuments || []}
                    properties={state?.lihtcProperties || []}
                    files={state?.files || []}
                    users={state?.users || []}
                    onOpenFile={(f) => {}}
                    onAction={(a) => {
                        if (a === 'toggleComplianceBin') setShowComplianceBin(true);
                        if (a === 'toggleNewApplicationIntake') {
                            // We will handle this state
                        }
                    }}
                    onEditTic={(d) => {}}
                    onViewTic={(d) => {}}
                    onUpdateDocument={(d) => {
                        const newDocs = state!.lihtcDocuments.map(doc => doc.id === d.id ? d : doc);
                        const newState = {...state!, lihtcDocuments: newDocs};
                        setState(newState);
                        api.saveData(newState);
                    }}
                    onClose={() => setShowComplianceAdmin(false)}
                />
            </div>
        )}
"""

if "setShowCompliancePin(true);" in code:
    print("Toggle exists")

# Let's see if there's a better place to inject. Let's find "showVirtualInterviewPin &&"
if "showVirtualInterviewPin &&" in code:
    code = code.replace("{showVirtualInterviewPin && (", render_block + "{showVirtualInterviewPin && (")

with open('App.tsx', 'w') as f:
    f.write(code)

