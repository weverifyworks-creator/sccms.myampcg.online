import fs from 'fs';

let code = fs.readFileSync('components/LiveChatWidget.tsx', 'utf-8');

// Add import { useData } from '../context/DataContext';
if (!code.includes("import { useData }")) {
    code = code.replace("import { motion, AnimatePresence } from 'motion/react';", "import { motion, AnimatePresence } from 'motion/react';\nimport { useData } from '../context/DataContext';");
}

// Add const { addHelpdeskTicket } = useData(); inside LiveChatWidget
code = code.replace("export const LiveChatWidget: React.FC<{isEmbedded?: boolean}> = ({ isEmbedded = false }) => {", "export const LiveChatWidget: React.FC<{isEmbedded?: boolean}> = ({ isEmbedded = false }) => {\n  const { addHelpdeskTicket } = useData();");

// Replace alert("Ticket submitted successfully. We will get back to you soon.");
// with actual ticket submission
const replaceStr = `addHelpdeskTicket({
        subject: \`Offline Chat Inquiry: \${issue || 'General Inquiry'}\`,
        priority: 'MEDIUM',
        category: 'Support',
        description: \`Name: \${name}\\nEmail: \${email}\\n\\n\${issue}\`,
        email: email,
        messages: [{
            id: Date.now().toString(),
            senderId: 'GUEST',
            senderName: name,
            body: issue,
            timestamp: new Date().toISOString()
        }]
      });
      alert("Ticket submitted successfully. We will get back to you soon.");`;

code = code.replace('alert("Ticket submitted successfully. We will get back to you soon.");', replaceStr);

fs.writeFileSync('components/LiveChatWidget.tsx', code);
console.log('Done');
