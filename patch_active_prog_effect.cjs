const fs = require('fs');
let code = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf8');

if (!code.includes('useEffect(() => { if (initialProfileId)')) {
    code = code.replace(
        `const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialProfileId || null);`,
        `const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialProfileId || null);
    
    useEffect(() => {
        if (initialProfileId) {
            setActiveTab('profiles');
            setSelectedProfileId(initialProfileId);
        }
    }, [initialProfileId]);`
    );
    fs.writeFileSync('components/ActiveProgramsDashboard.tsx', code);
}
