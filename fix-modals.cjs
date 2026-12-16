const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, 'components');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

let modifiedCount = 0;

for (const file of files) {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Find the main container of the modal. Usually it's the first div with bg-white and rounded
  // We can use a regex to find className="... bg-white ... rounded... " and add max-h-[90vh] overflow-y-auto
  
  const regex = /className="([^"]*bg-white[^"]*rounded[^"]*)"/g;
  let modified = false;
  
  content = content.replace(regex, (match, classNames) => {
    if (!classNames.includes('max-h-') && !classNames.includes('overflow-y-auto')) {
      // Only add to the first one we find that looks like a modal container
      // Usually modal containers have shadow-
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
