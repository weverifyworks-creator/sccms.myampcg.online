const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace("const chatHistory = session.messages.map((m: any) => \\`\\${m.sender}: \\${m.text}\\`).join('\\\\n');", "const chatHistory = session.messages.map((m: any) => m.sender + ': ' + m.text).join('\\n');");
content = content.replace("contents: \\`You are a helpful customer support agent. Respond briefly and naturally. History:\\\\n\\${chatHistory}\\\\nAgent:\\`", "contents: 'You are a helpful customer support agent. Respond briefly and naturally. History:\\n' + chatHistory + '\\nAgent:'");

fs.writeFileSync('server.ts', content);
console.log("Fixed");
