import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');
content = content.replace(
    "name: type === 'app' ? \\`Application_Program_Assistance_\\${profile.clientName}.pdf\\` : \\`Consent_of_Release_\\${profile.clientName}.pdf\\`,",
    "name: type === 'app' ? \\`\${profile.clientFileNumber}_Application_Program_Assistance.pdf\\` : \\`\${profile.clientFileNumber}_Consent_of_Release.pdf\\`,"
);
fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
