const fs = require('fs');

function fixJSX(file) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Find all className=`...` and replace with className={`...`}
  // Specifically we know we messed up things like className={`flex ...`} which should be className={\`flex ...\`}
  
  content = content.replace(/className=`([^`]+)`/g, (match, p1) => {
    return 'className={`' + p1 + '`}';
  });

  fs.writeFileSync(file, content);
}

fixJSX('components/LiveChatWidget.tsx');
fixJSX('components/LiveChatManagerNew.tsx');

console.log("Fixed files");
