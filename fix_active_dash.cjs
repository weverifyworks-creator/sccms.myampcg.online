const fs = require('fs');
let code = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf8');

code = code.replace(
  /checked=\{cp\.documents\.app\}/g,
  "checked={cp.documents?.app || false}"
);
code = code.replace(
  /checked=\{cp\.documents\.tic\}/g,
  "checked={cp.documents?.tic || false}"
);
code = code.replace(
  /checked=\{cp\.documents\.qualificationDocs\}/g,
  "checked={cp.documents?.qualificationDocs || false}"
);
code = code.replace(
  /checked=\{cp\.documents\.consentToRelease\}/g,
  "checked={cp.documents?.consentToRelease || false}"
);
code = code.replace(
  /checked=\{cp\.documents\.programGuidelines\}/g,
  "checked={cp.documents?.programGuidelines || false}"
);

code = code.replace(
  /\{Object\.values\(cp\.documents\)\.every\(v => v\) \? \(/g,
  "{cp.documents && Object.values(cp.documents).length > 0 && Object.values(cp.documents).every(v => v) ? ("
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', code);
