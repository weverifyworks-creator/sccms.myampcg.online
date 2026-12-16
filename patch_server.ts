import * as fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf-8');

const ticketRoute = `
  app.post("/api/helpdesk/ticket", (req, res) => {
    const { name, email, issue } = req.body;
    notifyAdmins({ type: 'new_ticket', ticket: { name, email, issue } });
    res.json({ success: true });
  });

  app.post("/api/helpdesk/chat/start", (req, res) => {
`;

code = code.replace(/app\.post\("\/api\/helpdesk\/chat\/start", \(req, res\) => \{/, ticketRoute.trim());

fs.writeFileSync('server.ts', code);
