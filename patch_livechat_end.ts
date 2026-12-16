import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatManagerNew.tsx', 'utf-8');

const jsPdfImport = `import { jsPDF } from 'jspdf';`;
if (!code.includes('jspdf')) {
    code = code.replace("import { motion } from 'motion/react';", "import { motion } from 'motion/react';\n" + jsPdfImport);
}

const endChatFunctionOriginal = `
  const endChat = () => {
    if (!selectedSessionId) return;
    // In a real app we'd call an API to mark it closed
    setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, status: 'closed' } : s));
    setSelectedSessionId(null);
  };
`;

const endChatFunctionNew = `
  const endChat = () => {
    if (!selectedSessionId) return;
    
    // Generate Report
    const session = sessions.find(s => s.id === selectedSessionId);
    if (session) {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("Live Chat Transaction Report", 20, 20);
      
      doc.setFontSize(12);
      doc.text(\`Session ID: \${session.id}\`, 20, 30);
      doc.text(\`Client Name: \${session.name}\`, 20, 40);
      doc.text(\`Client Email: \${session.email}\`, 20, 50);
      doc.text(\`Date: \${new Date().toLocaleString()}\`, 20, 60);
      
      doc.text("Transcript:", 20, 80);
      
      let y = 90;
      session.messages.forEach(msg => {
        if (y > 280) {
            doc.addPage();
            y = 20;
        }
        const senderText = msg.sender === 'user' ? session.name : (msg.isAi ? 'AI Copilot' : 'Agent');
        const text = doc.splitTextToSize(\`[\${new Date(msg.timestamp).toLocaleTimeString()}] \${senderText}: \${msg.text}\`, 170);
        doc.text(text, 20, y);
        y += 10 * text.length;
      });
      
      doc.save(\`Chat_Report_\${session.id}.pdf\`);
    }

    // In a real app we'd call an API to mark it closed
    setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, status: 'closed' as any } : s));
    setSelectedSessionId(null);
  };
`;

code = code.replace(endChatFunctionOriginal.trim(), endChatFunctionNew.trim());

fs.writeFileSync('components/LiveChatManagerNew.tsx', code);
