const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');

async function startImapListener(notifyAdminsCallback) {
  const config = {
    imap: {
      user: process.env.IMAP_USER || 'helpdesk@myampcg.online',
      password: process.env.IMAP_PASS || '',
      host: process.env.IMAP_HOST || 'mail.spacemail.com',
      port: parseInt(process.env.IMAP_PORT || '993'),
      tls: true,
      authTimeout: 3000,
      tlsOptions: { rejectUnauthorized: false }
    }
  };

  if (!config.imap.password) {
    console.log('No IMAP_PASS provided, skipping IMAP listener');
    return;
  }

  try {
    const connection = await imaps.connect(config);
    await connection.openBox('INBOX');

    console.log('IMAP Listener connected and watching INBOX');

    connection.on('mail', async (numNewMsgs) => {
      console.log(`Received ${numNewMsgs} new messages!`);
      const searchCriteria = ['UNSEEN'];
      const fetchOptions = { bodies: ['HEADER.FIELDS (FROM TO SUBJECT DATE)', 'TEXT'], markSeen: true };
      
      const messages = await connection.search(searchCriteria, fetchOptions);
      for (const item of messages) {
        const all = item.parts.find(p => p.which === 'TEXT');
        const header = item.parts.find(p => p.which === 'HEADER.FIELDS (FROM TO SUBJECT DATE)');
        const id = item.attributes.uid;
        const idHeader = "Imap-Id: " + id + "\r\n";
        
        try {
          const parsed = await simpleParser(idHeader + header.body + all.body);
          
          // Notify admins
          if (notifyAdminsCallback) {
            notifyAdminsCallback({
              type: 'new_email',
              email: {
                id: id.toString(),
                from: parsed.from?.text || 'Unknown',
                subject: parsed.subject || 'No Subject',
                body: parsed.text || '',
                date: parsed.date || new Date().toISOString()
              }
            });
          }
        } catch(err) {
          console.error("Error parsing message", err);
        }
      }
    });

  } catch (err) {
    console.error('Failed to start IMAP listener:', err);
  }
}
module.exports = startImapListener;
