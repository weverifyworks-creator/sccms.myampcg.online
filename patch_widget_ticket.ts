import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatWidget.tsx', 'utf-8');

const oldStartChat = `
    if (!config.online && !config.aiCopilot) {
      alert("Ticket submitted successfully. We will get back to you soon.");
      setIsOpen(false);
      return;
    }
`;

const newStartChat = `
    if (!config.online && !config.aiCopilot) {
      try {
        await fetch('/api/helpdesk/ticket', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, issue })
        });
        alert("Ticket submitted successfully. We will get back to you soon.");
        setIsOpen(false);
      } catch (err) {
        console.error(err);
      }
      return;
    }
`;

code = code.replace(oldStartChat.trim(), newStartChat.trim());

fs.writeFileSync('components/LiveChatWidget.tsx', code);
