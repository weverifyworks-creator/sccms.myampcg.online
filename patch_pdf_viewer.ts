import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

// Add onOpenFile to Props
content = content.replace(
    /onSubmitFile\?: \(profile: ClientProgramProfile\) => void;/,
    "onSubmitFile?: (profile: ClientProgramProfile) => void;\n    onOpenFile?: (file: ManagedFile) => void;"
);

// Add onOpenFile to the component parameters
content = content.replace(
    /onSubmitFile \} \)/,
    "onSubmitFile, onOpenFile } )"
);

// I might need to make sure I match the exact function signature
content = content.replace(
    /onSubmitFile \}\) => \{/,
    "onSubmitFile, onOpenFile }) => {"
);

// Update the "View PDF" button to use onOpenFile
content = content.replace(
    /if \(file\.content\.startsWith\('data:application\/pdf'\)\) \{[\s\S]*?\}\s*\} else \{[\s\S]*?\}\s*\}/g,
    `if (onOpenFile) {
        onOpenFile(file);
    } else {
        if (file.content.startsWith('data:application/pdf')) {
            const pdfWindow = window.open("");
            if (pdfWindow) {
                pdfWindow.document.write(\\\`<iframe width='100%' height='100%' src='\\\${file.content}'></iframe>\\\`);
            }
        } else {
            window.open(file.content, '_blank');
        }
    }`
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);

let appContent = fs.readFileSync('App.tsx', 'utf-8');
appContent = appContent.replace(
    /onGenerateTic=\{handleGenerateTicFromProfile\} managedFiles=\{state\.managedFiles\}/,
    "onGenerateTic={handleGenerateTicFromProfile} managedFiles={state.managedFiles} onOpenFile={setPdfToView}"
);
fs.writeFileSync('App.tsx', appContent);
