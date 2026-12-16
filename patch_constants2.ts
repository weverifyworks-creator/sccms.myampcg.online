import fs from 'fs';

let code = fs.readFileSync('constants.ts', 'utf-8');

code = code.replace(/\{ text: '💬 Live Chat Manager'.*\},\n/, '');

fs.writeFileSync('constants.ts', code);
console.log('Done');
