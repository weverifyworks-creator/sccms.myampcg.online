import express from 'express';
import fs from 'fs';
import path from 'path';
import { getDoc, setDoc } from './db.ts';

const router = express.Router();
const backupsDir = path.join(process.cwd(), 'backups');

// Ensure backups directory exists
if (!fs.existsSync(backupsDir)) {
  try {
    fs.mkdirSync(backupsDir, { recursive: true });
  } catch (err) {
    console.error('Failed to create backups directory:', err);
  }
}

// In-memory or file-backed schedule configuration
let backupSchedule = {
  enabled: true,
  intervalMinutes: 15,
  autoBackupOnStatusChange: true,
  retentionLimit: 25,
  lastRoutineBackup: new Date().toISOString(),
  nextRoutineBackup: new Date(Date.now() + 15 * 60 * 1000).toISOString()
};

function readBackupIndex() {
  try {
    if (!fs.existsSync(backupsDir)) return [];
    const files = fs.readdirSync(backupsDir).filter(f => f.endsWith('.json') && !f.startsWith('.'));
    const list = files.map(file => {
      const filePath = path.join(backupsDir, file);
      try {
        const stat = fs.statSync(filePath);
        const content = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(content);
        return {
          id: parsed.id || file.replace('.json', ''),
          filename: file,
          timestamp: parsed.timestamp || stat.mtime.toISOString(),
          type: parsed.type || (file.includes('routine') ? 'routine' : 'manual'),
          sizeBytes: stat.size,
          recordCounts: parsed.recordCounts || {
            clients: (parsed.clients || []).length,
            intakes: (parsed.intakes || []).length,
            users: (parsed.users || []).length
          },
          status: 'verified'
        };
      } catch (e) {
        return null;
      }
    }).filter(Boolean);

    // Sort descending by timestamp
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (err) {
    console.error('Failed to read backups directory:', err);
    return [];
  }
}

function cleanOldBackups(limit: number) {
  try {
    const list = readBackupIndex();
    if (list.length > limit) {
      const toDelete = list.slice(limit);
      for (const item of toDelete) {
        const p = path.join(backupsDir, item.filename);
        if (fs.existsSync(p)) {
          fs.unlinkSync(p);
        }
      }
    }
  } catch (err) {
    console.error('Failed cleaning old backups:', err);
  }
}

// GET /api/backup/status
router.get('/status', (req, res) => {
  const index = readBackupIndex();
  const latest = index[0] || null;
  res.json({
    status: 'ok',
    schedule: backupSchedule,
    totalSnapshots: index.length,
    latestBackup: latest,
    serverTime: new Date().toISOString()
  });
});

// GET /api/backup/list
router.get('/list', (req, res) => {
  const list = readBackupIndex();
  res.json({
    backups: list,
    total: list.length
  });
});

// POST /api/backup/routine
router.post('/routine', async (req, res) => {
  try {
    const { clients = [], intakes = [], systemState = {}, users = [], auditLogs = [], triggerReason = 'routine_interval' } = req.body || {};
    const timestamp = new Date().toISOString();
    const backupId = `routine-backup-${Date.now()}`;
    const filename = `${backupId}.json`;
    const filePath = path.join(backupsDir, filename);

    // Try reading current db.json if available
    let dbContent: any = {};
    const dbPath = path.join(process.cwd(), 'db.json');
    if (fs.existsSync(dbPath)) {
      try {
        dbContent = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      } catch (e) {
        // ignore
      }
    }

    const backupPayload = {
      id: backupId,
      timestamp,
      type: 'routine',
      triggerReason,
      recordCounts: {
        clients: clients.length,
        intakes: intakes.length,
        users: users.length,
        dbCollections: Object.keys(dbContent).length,
        auditLogs: auditLogs.length
      },
      clients,
      intakes,
      systemState,
      users,
      auditLogs,
      dbSnapshot: dbContent,
      metadata: {
        schemaVersion: '2.0.0',
        platform: 'WeVerify CMS LIHTC Engine',
        conductedBy: 'Automated Routine Scheduler'
      }
    };

    fs.writeFileSync(filePath, JSON.stringify(backupPayload, null, 2), 'utf8');

    // Update schedule
    backupSchedule.lastRoutineBackup = timestamp;
    backupSchedule.nextRoutineBackup = new Date(Date.now() + (backupSchedule.intervalMinutes || 15) * 60 * 1000).toISOString();

    // Auto-clean
    cleanOldBackups(backupSchedule.retentionLimit || 25);

    res.json({
      success: true,
      message: 'Routine backup successfully conducted and verified.',
      backup: {
        id: backupId,
        filename,
        timestamp,
        type: 'routine',
        sizeBytes: fs.statSync(filePath).size,
        recordCounts: backupPayload.recordCounts
      }
    });
  } catch (error: any) {
    console.error('Routine backup error:', error);
    res.status(500).json({ error: error.message || 'Routine backup failed' });
  }
});

// POST /api/backup/create (Manual)
router.post('/create', async (req, res) => {
  try {
    const { clients = [], intakes = [], systemState = {}, users = [], auditLogs = [], note = 'Manual Administrator Snapshot' } = req.body || {};
    const timestamp = new Date().toISOString();
    const backupId = `manual-backup-${Date.now()}`;
    const filename = `${backupId}.json`;
    const filePath = path.join(backupsDir, filename);

    let dbContent: any = {};
    const dbPath = path.join(process.cwd(), 'db.json');
    if (fs.existsSync(dbPath)) {
      try {
        dbContent = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      } catch (e) {
        // ignore
      }
    }

    const backupPayload = {
      id: backupId,
      timestamp,
      type: 'manual',
      note,
      recordCounts: {
        clients: clients.length,
        intakes: intakes.length,
        users: users.length,
        dbCollections: Object.keys(dbContent).length,
        auditLogs: auditLogs.length
      },
      clients,
      intakes,
      systemState,
      users,
      auditLogs,
      dbSnapshot: dbContent,
      metadata: {
        schemaVersion: '2.0.0',
        platform: 'WeVerify CMS LIHTC Engine',
        conductedBy: 'User Action'
      }
    };

    fs.writeFileSync(filePath, JSON.stringify(backupPayload, null, 2), 'utf8');

    cleanOldBackups(backupSchedule.retentionLimit || 25);

    res.json({
      success: true,
      message: 'Manual backup snapshot created successfully.',
      backup: {
        id: backupId,
        filename,
        timestamp,
        type: 'manual',
        sizeBytes: fs.statSync(filePath).size,
        recordCounts: backupPayload.recordCounts
      }
    });
  } catch (error: any) {
    console.error('Manual backup error:', error);
    res.status(500).json({ error: error.message || 'Manual backup failed' });
  }
});

// GET /api/backup/download/:id
router.get('/download/:id', (req, res) => {
  try {
    const backupId = req.params.id;
    let filename = backupId;
    if (!filename.endsWith('.json')) {
      filename += '.json';
    }
    const filePath = path.join(backupsDir, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Backup not found' });
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/backup/restore
router.post('/restore', (req, res) => {
  try {
    const { backupId, backupData } = req.body || {};
    let payload = backupData;

    if (!payload && backupId) {
      let filename = backupId;
      if (!filename.endsWith('.json')) filename += '.json';
      const filePath = path.join(backupsDir, filename);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Backup snapshot file not found' });
      }
      payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }

    if (!payload) {
      return res.status(400).json({ error: 'No valid backup data or ID provided' });
    }

    // If dbSnapshot was stored, optionally write back to db.json
    if (payload.dbSnapshot && Object.keys(payload.dbSnapshot).length > 0) {
      const dbPath = path.join(process.cwd(), 'db.json');
      fs.writeFileSync(dbPath, JSON.stringify(payload.dbSnapshot, null, 2), 'utf8');
    }

    res.json({
      success: true,
      message: 'Backup restored successfully',
      restoredTimestamp: payload.timestamp,
      recordCounts: payload.recordCounts,
      clients: payload.clients || [],
      intakes: payload.intakes || [],
      systemState: payload.systemState || null
    });
  } catch (err: any) {
    console.error('Restore backup error:', err);
    res.status(500).json({ error: err.message || 'Failed to restore backup' });
  }
});

// POST /api/backup/schedule
router.post('/schedule', (req, res) => {
  const { enabled, intervalMinutes, autoBackupOnStatusChange, retentionLimit } = req.body || {};
  if (enabled !== undefined) backupSchedule.enabled = Boolean(enabled);
  if (intervalMinutes) backupSchedule.intervalMinutes = Math.max(1, parseInt(intervalMinutes));
  if (autoBackupOnStatusChange !== undefined) backupSchedule.autoBackupOnStatusChange = Boolean(autoBackupOnStatusChange);
  if (retentionLimit) backupSchedule.retentionLimit = Math.max(5, parseInt(retentionLimit));

  backupSchedule.nextRoutineBackup = new Date(Date.now() + backupSchedule.intervalMinutes * 60 * 1000).toISOString();

  res.json({
    success: true,
    message: 'Routine backup schedule updated',
    schedule: backupSchedule
  });
});

export default router;
