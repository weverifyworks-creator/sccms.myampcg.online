import fs from 'fs';

let code = fs.readFileSync('src/weverify/pages/Helpdesk.tsx', 'utf-8');

// Remove the admin tab button
const adminBtnRegex = /<button\s+onClick=\{\(\) => setPanelTab\('admin'\)\}[\s\S]*?<\/button>/;
code = code.replace(adminBtnRegex, '');

// Remove the admin panel content
// Look for {panelTab === 'admin' && ( ... )}
// We can just use a trick to replace the whole block by finding its start and end.
const adminPanelStart = "{panelTab === 'admin' && (";
const startIndex = code.indexOf(adminPanelStart);
if (startIndex !== -1) {
    // Find the matching closing brace/paren
    let openCount = 0;
    let endIndex = startIndex;
    for (let i = startIndex; i < code.length; i++) {
        if (code[i] === '{' || code[i] === '(') openCount++;
        if (code[i] === '}' || code[i] === ')') openCount--;
        
        // When we close the outermost block
        if (openCount === 0 && (code[i] === '}' || code[i] === ')')) {
            // Need to match exactly the `)}` at the end
            if (code[i] === ')' && code.slice(i, i + 2) === ')}' && openCount === -1) { // -1 because we didn't count the initial {
                // Actually easier to just find the end manually if the block is too complex
            }
        }
    }
}
