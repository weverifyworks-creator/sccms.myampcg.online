with open('components/Hud90103Wizard.tsx', 'r') as f:
    code = f.read()

code = code.replace(
    "import { addDoc, collection } from 'firebase/firestore';",
    "import { useData } from '../context/DataContext';\nimport { api } from '../services/api';"
)
code = code.replace(
    "import { db } from '../db/firebase';",
    ""
)

code = code.replace(
    "export const Hud90103Wizard: React.FC<Hud90103WizardProps> = ({ onClose, currentUser }) => {",
    "export const Hud90103Wizard: React.FC<Hud90103WizardProps> = ({ onClose, currentUser }) => {\n    const { state, setState } = useData();"
)

replace_target = """    const handleSave = async () => {
        setSaving(true);
        try {
            await addDoc(collection(db, 'compliance_bin'), {
                documentType: 'HUD-90103 Verification of Deposit',
                clientName: formData.applicantName,
                submittedBy: currentUser?.name || 'Unknown',
                submittedDate: new Date().toISOString(),
                status: 'Under Review',
                data: formData,
                sourceUrl: 'https://www.hud.gov/sites/documents/90103.pdf'
            });
            setSaved(true);
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (e) {
            console.error(e);
            setSaving(false);
        }
    };"""

replacement = """    const handleSave = async () => {
        setSaving(true);
        // Simulate network delay
        await new Promise(res => setTimeout(res, 1500));
        
        const newItem = {
            id: `HUD90103-${Date.now()}`,
            clientName: formData.applicantName,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review',
            packetData: {
                ...formData,
                documentType: 'HUD-90103 Verification of Deposit',
                sourceUrl: 'https://www.hud.gov/sites/documents/90103.pdf'
            }
        };
        
        if (state) {
            const newState = {
                ...state,
                complianceBinItems: [newItem, ...(state.complianceBinItems || [])]
            };
            setState(newState);
            api.saveData(newState);
        }
        
        setSaved(true);
        setTimeout(() => {
            onClose();
        }, 2000);
    };"""

code = code.replace(replace_target, replacement)

with open('components/Hud90103Wizard.tsx', 'w') as f:
    f.write(code)
