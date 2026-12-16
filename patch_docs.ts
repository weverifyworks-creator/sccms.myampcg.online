import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

const replacement = `
                                    <div className="space-y-2">
                                        {(() => {
                                            const clientFiles = (managedFiles || []).filter(f => f.clientId === selectedProfile.clientId || f.clientId === selectedProfile.id);
                                            if (clientFiles.length === 0) {
                                                return <div className="text-center py-6 text-sm text-gray-500">No documents uploaded for this profile.</div>;
                                            }
                                            return clientFiles.map(file => (
                                                <div key={file.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors gap-2">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <FileText className="w-5 h-5 text-red-500 shrink-0" />
                                                        <div className="truncate">
                                                            <p className="text-sm font-medium text-gray-800 truncate">{file.name}</p>
                                                            <p className="text-xs text-gray-500">{new Date(file.createdAt).toLocaleString()}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <button onClick={() => {
                                                            // Set a global state or dispatch event to open PDF viewer modal
                                                            // As a simple fallback, open in new tab if it's base64 or a real URL
                                                            if (file.url) {
                                                                // Open in new tab or create a blob if base64
                                                                if (file.url.startsWith('data:application/pdf')) {
                                                                    const pdfWindow = window.open("");
                                                                    if (pdfWindow) {
                                                                        pdfWindow.document.write(\`<iframe width='100%' height='100%' src='\${file.url}'></iframe>\`);
                                                                    }
                                                                } else {
                                                                    window.open(file.url, '_blank');
                                                                }
                                                            }
                                                        }} className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded hover:bg-blue-100 transition-colors">
                                                            View PDF
                                                        </button>
                                                        <a href={file.url} download={file.name} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 transition-colors flex items-center gap-1">
                                                            <Download className="w-3 h-3" /> Download
                                                        </a>
                                                    </div>
                                                </div>
                                            ));
                                        })()}
                                    </div>
`;

content = content.replace(
    /<div className="space-y-2">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/,
    replacement + "</div></div></div></div></div>"
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
