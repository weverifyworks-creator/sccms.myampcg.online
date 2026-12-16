import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

content = content.replace(
    /pdfWindow\.document\.write\(\\`<iframe width='100%' height='100%' src='\\\$\{file\.content\}'><\/iframe>\\`\);/,
    "pdfWindow.document.write(`<iframe width='100%' height='100%' src='${file.content}'></iframe>`);"
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
