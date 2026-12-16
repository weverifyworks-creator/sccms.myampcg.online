const fs = require('fs');
let code = fs.readFileSync('constants.ts', 'utf-8');

const newGroup = `
            {
                title: 'Client Management',
                buttons: [
                    { text: '👥 Client CMS (Annual)', action: 'toggleClientCms', className: 'bg-indigo-600 text-white description: Manage annual certifications and compliance docs for clients.' }
                ]
            },
`;

code = code.replace("title: 'Audit Tools',", newGroup + "            {\n                title: 'Audit Tools',");
fs.writeFileSync('constants.ts', code);
