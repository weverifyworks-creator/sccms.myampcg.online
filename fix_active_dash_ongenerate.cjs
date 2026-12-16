const fs = require('fs');
let code = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf8');

code = code.replace(
  "currentUser: User;",
  "currentUser: User;\n    onGenerateTic?: (profile: ClientProgramProfile) => void;"
);

code = code.replace(
  "currentUser }) => {",
  "currentUser, onGenerateTic }) => {"
);

code = code.replace(
  /<button onClick=\{\(\) => alert\(\`Generated TIC for \$\{cp\.clientName\}\`\)\} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 w-full">Generate TIC<\/button>/g,
  '<button onClick={() => onGenerateTic ? onGenerateTic(cp) : alert(`Generated TIC for ${cp.clientName}`)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 w-full">Generate TIC</button>'
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', code);
