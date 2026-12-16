import fs from 'fs';
let content = fs.readFileSync('App.tsx', 'utf-8');

const regex = /if \(profileId\) \{\s*setState\(prev => \{/;

const replacement = `if (profileId) {
            const profile = state.clientProgramProfiles.find(p => p.id === profileId);
            if (profile && profile.clientFileNumber) {
                file.name = \`\${profile.clientFileNumber}_TIC_\${ticData.propertyName.replace(/\\s/g, '_')}_\${ticData.unitNumber}.pdf\`;
            }
            setState(prev => {`;

content = content.replace(regex, replacement);

fs.writeFileSync('App.tsx', content);
