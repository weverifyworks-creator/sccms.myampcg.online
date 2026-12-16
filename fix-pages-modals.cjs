const fs = require('fs');
const path = require('path');

const pagesDir = path.join(__dirname, 'src', 'weverify', 'pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.tsx'));

let modifiedCount = 0;

for (const file of files) {
  const filePath = path.join(pagesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  const regex = /className="([^"]*bg-white[^"]*rounded[^"]*)"/g;
  let modified = false;
  
  content = content.replace(regex, (match, classNames) => {
    if (!classNames.includes('max-h-') && !classNames.includes('overflow-y-auto')) {
      if (classNames.includes('shadow-')) {
        modified = true;
        return `className="${classNames} max-h-[90vh] overflow-y-auto"`;
      }
    }
    return match;
  });
  
  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    modifiedCount++;
    console.log(`Modified ${file}`);
  }
}

console.log(`Modified ${modifiedCount} files.`);
