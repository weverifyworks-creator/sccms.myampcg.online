const fs = require('fs');
let code = fs.readFileSync('components/NewIntakeModal.tsx', 'utf8');

const oldState = `    const [email, setEmail] = useState('');
    const [programId, setProgramId] = useState('');
    const [statusMessage, setStatusMessage] = useState('');`;

const newState = `    const [email, setEmail] = useState('');
    const [programId, setProgramId] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [householdSize, setHouseholdSize] = useState('1');
    const [annualIncome, setAnnualIncome] = useState('');
    const [totalAssets, setTotalAssets] = useState('');
    const [moveInDate, setMoveInDate] = useState('');`;

code = code.replace(oldState, newState);

const oldInputs = `                                <input type="number" placeholder="Household Size" className="border p-2 rounded" required />
                                <input type="number" placeholder="Annual Income ($)" className="border p-2 rounded" required />
                                <input type="number" placeholder="Total Assets ($)" className="border p-2 rounded" />
                                <input type="text" placeholder="Move-in Date" className="border p-2 rounded" />`;

const newInputs = `                                <input type="number" placeholder="Household Size" className="border p-2 rounded" required value={householdSize} onChange={e => setHouseholdSize(e.target.value)} />
                                <input type="number" placeholder="Annual Income ($)" className="border p-2 rounded" required value={annualIncome} onChange={e => setAnnualIncome(e.target.value)} />
                                <input type="number" placeholder="Total Assets ($)" className="border p-2 rounded" value={totalAssets} onChange={e => setTotalAssets(e.target.value)} />
                                <input type="date" placeholder="Move-in Date" className="border p-2 rounded" value={moveInDate} onChange={e => setMoveInDate(e.target.value)} />`;

code = code.replace(oldInputs, newInputs);

const oldSubmit = `            documents: {
                app: true,
                tic: true,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
            },
            ticData: { generated: true }`;

const newSubmit = `            documents: {
                app: true,
                tic: true,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
            },
            ticData: {
                householdSize: parseInt(householdSize) || 1,
                annualIncome: parseFloat(annualIncome) || 0,
                totalAssets: parseFloat(totalAssets) || 0,
                moveInDate,
                generated: true,
                isFederalAssistance: 'No'
            }`;

code = code.replace(oldSubmit, newSubmit);

fs.writeFileSync('components/NewIntakeModal.tsx', code);
