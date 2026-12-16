import fs from 'fs';

let code = fs.readFileSync('src/weverify/pages/AdminDashboard.tsx', 'utf-8');

const regex = /\{chatSessions\.length > 0 && \([\s\S]*?\}\)/;
code = code.replace(regex, '');

fs.writeFileSync('src/weverify/pages/AdminDashboard.tsx', code);
console.log('Done');
