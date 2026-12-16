const fs = require('fs');
let code = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf8');

code = code.replace(
  `interface Props {
    activePrograms: ActiveProgram[];`,
  `interface Props {
    initialProfileId?: string;
    activePrograms: ActiveProgram[];`
);

code = code.replace(
  `const ActiveProgramsDashboard: React.FC<Props> = ({ activePrograms = [], clientProfiles = [], onUpdateState, leads = [], currentUser, managedFiles = [], onGenerateTic, onSubmitFile }) => {
    const [activeTab, setActiveTab] = useState<'programs' | 'intake' | 'profiles'>('programs');`,
  `const ActiveProgramsDashboard: React.FC<Props> = ({ initialProfileId, activePrograms = [], clientProfiles = [], onUpdateState, leads = [], currentUser, managedFiles = [], onGenerateTic, onSubmitFile }) => {
    const [activeTab, setActiveTab] = useState<'programs' | 'intake' | 'profiles'>(initialProfileId ? 'profiles' : 'programs');`
);

code = code.replace(
  `    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);`,
  `    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialProfileId || null);`
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', code);
