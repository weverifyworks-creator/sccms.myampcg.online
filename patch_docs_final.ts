import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

content = content.replace(
    /<a href=\{file\.content\} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-600 hover:underline">View<\/a>/g,
    `<button onClick={() => {
        if (onOpenFile) {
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
        }
    }} className="text-sm font-medium text-blue-600 hover:underline">View PDF</button>
    <a href={file.content} download={file.name} className="text-sm font-medium text-gray-600 hover:text-gray-900">Download</a>`
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
