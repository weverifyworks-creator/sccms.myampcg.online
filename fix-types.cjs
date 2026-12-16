const fs = require('fs');
let code = fs.readFileSync('types.ts', 'utf8');
code = code.replace(
  "    activePrograms: ActiveProgram[];\n    clientProgramProfiles: ClientProgramProfile[];",
  ""
);
code = code.replace(
  "notes: string; // Re-added for persistent notes module",
  "notes: string; // Re-added for persistent notes module\n    activePrograms: ActiveProgram[];\n    clientProgramProfiles: ClientProgramProfile[];"
);
fs.writeFileSync('types.ts', code);
