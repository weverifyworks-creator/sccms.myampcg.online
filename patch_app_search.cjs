const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
  `  const [initialFileOrFolderId, setInitialFileOrFolderId] = useState<string | null>(null);`,
  `  const [initialFileOrFolderId, setInitialFileOrFolderId] = useState<string | null>(null);
  const [initialProfileId, setInitialProfileId] = useState<string | null>(null);`
);

code = code.replace(
  `    if (type === 'file' || type === 'folder') { setInitialFileOrFolderId(item.id); setActiveModal('fileManager'); }`,
  `    if (type === 'file' || type === 'folder') { setInitialFileOrFolderId(item.id); setActiveModal('fileManager'); }
    if (type === 'clientProfile') { setInitialProfileId(item.id); setActiveModal('activeProgramsPin'); }
    if (type === 'activeProgram') { setInitialProfileId(null); setActiveModal('activeProgramsPin'); }`
);

// We need to pass initialProfileId to ActiveProgramsDashboard. Wait, activeProgramsPin just authenticates, then sets mainView.
// Where is ActiveProgramsDashboard rendered? It's rendered when mainView === 'Active Programs'. Let's find it.
// Let's modify the code that renders it.
