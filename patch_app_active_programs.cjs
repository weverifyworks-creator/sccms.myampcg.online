const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
  `{mainView === 'Active Programs' && <ActiveProgramsDashboard activePrograms={activePrograms} clientProfiles={clientProgramProfiles}`,
  `{mainView === 'Active Programs' && <ActiveProgramsDashboard initialProfileId={initialProfileId} activePrograms={activePrograms} clientProfiles={clientProgramProfiles}`
);

fs.writeFileSync('App.tsx', code);
