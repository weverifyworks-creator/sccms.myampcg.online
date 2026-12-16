const fs = require('fs');
let code = fs.readFileSync('types.ts', 'utf8');

code = code.replace(
  `  type: 'lead' | 'invoice' | 'workflow' | 'file' | 'folder' | 'task' | 'user';`,
  `  type: 'lead' | 'invoice' | 'workflow' | 'file' | 'folder' | 'task' | 'user' | 'clientProfile' | 'activeProgram';`
);

fs.writeFileSync('types.ts', code);
