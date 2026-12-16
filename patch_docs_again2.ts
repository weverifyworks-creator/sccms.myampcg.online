import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

// I also need to update the rendering of the list to use file.content instead of file.url
// since ManagedFile uses content to store the base64 URL.

content = content.replace(/file\.url/g, "file.content");

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
