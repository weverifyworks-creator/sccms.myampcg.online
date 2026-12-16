const fs = require('fs');
let code = fs.readFileSync('components/GlobalSearch.tsx', 'utf8');

code = code.replace(
  `// Search Workflow`,
  `// Search Profiles and Programs
    const profiles = state.clientProgramProfiles.filter(p => 
        p.clientName.toLowerCase().includes(term) ||
        (p.email && p.email.toLowerCase().includes(term)) ||
        p.clientFileNumber.toLowerCase().includes(term)
    ).map(p => ({ id: p.id, type: 'clientProfile' as const, title: p.clientName, description: 'File: ' + p.clientFileNumber, item: p }));
    if (profiles.length > 0) results.push({ category: 'Client Profiles', items: profiles });

    const programs = state.activePrograms.filter(p => 
        p.name.toLowerCase().includes(term)
    ).map(p => ({ id: p.id, type: 'activeProgram' as const, title: p.name, description: 'Active Program', item: p }));
    if (programs.length > 0) results.push({ category: 'Active Programs', items: programs });

    // Search Workflow`
);

fs.writeFileSync('components/GlobalSearch.tsx', code);
