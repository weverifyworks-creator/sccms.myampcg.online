import re

with open('App.tsx', 'r') as f:
    code = f.read()

# Add state
code = code.replace(
    "const [showComplianceAdmin, setShowComplianceAdmin] = useState(false);",
    "const [showComplianceAdmin, setShowComplianceAdmin] = useState(false);\n  const [showNewApplicationIntake, setShowNewApplicationIntake] = useState(false);"
)

# Add import
code = code.replace(
    "import CompliancePinModal from './components/CompliancePinModal';",
    "import CompliancePinModal from './components/CompliancePinModal';\nimport { NewApplicationIntakeModal } from './components/NewApplicationIntakeModal';"
)

# Update the render block we just added to set state for NewApplicationIntake
code = code.replace(
    "if (a === 'toggleNewApplicationIntake') {",
    "if (a === 'toggleNewApplicationIntake') setShowNewApplicationIntake(true);"
)

# Add the NewApplicationIntakeModal render block
intake_render = """
        {showNewApplicationIntake && (
            <NewApplicationIntakeModal
                currentUser={currentUser}
                onClose={() => setShowNewApplicationIntake(false)}
                onSave={(doc, file) => {
                    const newState = {
                        ...state!,
                        lihtcDocuments: [...state!.lihtcDocuments, doc],
                        files: [...state!.files, file]
                    };
                    setState(newState);
                    api.saveData(newState);
                }}
            />
        )}
"""

code = code.replace("{showVirtualInterviewPin && (", intake_render + "{showVirtualInterviewPin && (")

with open('App.tsx', 'w') as f:
    f.write(code)

