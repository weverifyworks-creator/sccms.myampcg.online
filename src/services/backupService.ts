import { clients, updateClient } from '../store';
import { Client } from '../types';

export interface BackupSnapshotMeta {
  id: string;
  filename?: string;
  timestamp: string;
  type: 'routine' | 'manual';
  triggerReason?: string;
  note?: string;
  sizeBytes?: number;
  recordCounts: {
    clients: number;
    intakes: number;
    users?: number;
    auditLogs?: number;
    dbCollections?: number;
  };
  status: 'verified' | 'pending' | 'failed';
}

export interface BackupScheduleConfig {
  enabled: boolean;
  intervalMinutes: number; // e.g. 15, 30, 60, 360, 1440
  autoBackupOnStatusChange: boolean;
  retentionLimit: number;
  lastRoutineBackup: string;
  nextRoutineBackup: string;
}

const STORAGE_KEY_BACKUPS = 'wv_backups_vault';
const STORAGE_KEY_CONFIG = 'wv_backup_config';

const DEFAULT_CONFIG: BackupScheduleConfig = {
  enabled: true,
  intervalMinutes: 15,
  autoBackupOnStatusChange: true,
  retentionLimit: 25,
  lastRoutineBackup: new Date().toISOString(),
  nextRoutineBackup: new Date(Date.now() + 15 * 60 * 1000).toISOString()
};

let schedulerTimer: any = null;
const listeners: Set<() => void> = new Set();

export const subscribeBackupStatus = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notify = () => {
  listeners.forEach(fn => {
    try {
      fn();
    } catch (e) {
      console.error('Backup listener error:', e);
    }
  });
};

export function getBackupConfig(): BackupScheduleConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_CONFIG;
}

export function saveBackupConfig(cfg: Partial<BackupScheduleConfig>): BackupScheduleConfig {
  const current = getBackupConfig();
  const updated: BackupScheduleConfig = {
    ...current,
    ...cfg,
    nextRoutineBackup: new Date(Date.now() + (cfg.intervalMinutes || current.intervalMinutes) * 60 * 1000).toISOString()
  };
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(updated));
  } catch (e) {
    // ignore
  }

  // Also sync with server
  fetch('/api/backup/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updated)
  }).catch(() => {});

  restartScheduler();
  notify();
  return updated;
}

export function getLocalBackups(): BackupSnapshotMeta[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BACKUPS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore
  }
  return [];
}

function saveLocalBackups(list: BackupSnapshotMeta[]) {
  try {
    localStorage.setItem(STORAGE_KEY_BACKUPS, JSON.stringify(list));
  } catch (e) {
    // ignore
  }
}

/**
 * Conduct a routine automated backup
 */
export async function conductRoutineBackup(triggerReason = 'routine_interval'): Promise<BackupSnapshotMeta> {
  const currentClients = clients || [];
  let intakes: any[] = [];
  try {
    const queueRaw = localStorage.getItem('wv_queue');
    if (queueRaw) intakes = JSON.parse(queueRaw);
  } catch (e) {}

  const timestamp = new Date().toISOString();
  const backupId = `routine-backup-${Date.now()}`;

  const snapshotMeta: BackupSnapshotMeta = {
    id: backupId,
    timestamp,
    type: 'routine',
    triggerReason,
    status: 'verified',
    recordCounts: {
      clients: currentClients.length,
      intakes: intakes.length
    }
  };

  // 1. Send to server for persistent disk/database storage
  try {
    const res = await fetch('/api/backup/routine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clients: currentClients,
        intakes,
        triggerReason,
        systemState: {
          url: window.location.href,
          userAgent: navigator.userAgent
        }
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.backup) {
        snapshotMeta.sizeBytes = data.backup.sizeBytes;
        snapshotMeta.filename = data.backup.filename;
      }
    }
  } catch (err) {
    console.warn('Backend routine backup endpoint call failed, cached locally:', err);
  }

  // 2. Cache in local backups vault
  const localList = getLocalBackups();
  const updatedList = [snapshotMeta, ...localList.filter(b => b.id !== backupId)].slice(0, 30);
  saveLocalBackups(updatedList);

  // 3. Update config schedule
  const cfg = getBackupConfig();
  saveBackupConfig({
    lastRoutineBackup: timestamp,
    nextRoutineBackup: new Date(Date.now() + cfg.intervalMinutes * 60 * 1000).toISOString()
  });

  notify();
  return snapshotMeta;
}

/**
 * Conduct an immediate manual snapshot
 */
export async function conductManualBackup(note = 'Manual Administrator Snapshot'): Promise<BackupSnapshotMeta> {
  const currentClients = clients || [];
  let intakes: any[] = [];
  try {
    const queueRaw = localStorage.getItem('wv_queue');
    if (queueRaw) intakes = JSON.parse(queueRaw);
  } catch (e) {}

  const timestamp = new Date().toISOString();
  const backupId = `manual-backup-${Date.now()}`;

  const snapshotMeta: BackupSnapshotMeta = {
    id: backupId,
    timestamp,
    type: 'manual',
    note,
    status: 'verified',
    recordCounts: {
      clients: currentClients.length,
      intakes: intakes.length
    }
  };

  try {
    const res = await fetch('/api/backup/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clients: currentClients,
        intakes,
        note,
        systemState: {
          url: window.location.href
        }
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.backup) {
        snapshotMeta.sizeBytes = data.backup.sizeBytes;
        snapshotMeta.filename = data.backup.filename;
      }
    }
  } catch (err) {
    console.warn('Backend manual backup endpoint call failed, cached locally:', err);
  }

  const localList = getLocalBackups();
  const updatedList = [snapshotMeta, ...localList.filter(b => b.id !== backupId)].slice(0, 30);
  saveLocalBackups(updatedList);

  notify();
  return snapshotMeta;
}

/**
 * Triggered automatically on status change if enabled in config
 */
export function triggerAutoBackupOnStatusChange(clientName: string, newStatus: string) {
  const cfg = getBackupConfig();
  if (!cfg.enabled || !cfg.autoBackupOnStatusChange) return;

  conductRoutineBackup(`status_change_${newStatus}_for_${clientName}`).catch(err => {
    console.error('Auto backup on status change failed:', err);
  });
}

/**
 * Download a backup file
 */
export function downloadBackupSnapshot(snapshotId: string) {
  // Direct server download
  const downloadUrl = `/api/backup/download/${snapshotId}`;
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.setAttribute('download', `${snapshotId}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export current state as a portable JSON backup file immediately
 */
export function exportCurrentStateAsJson() {
  const currentClients = clients || [];
  let intakes: any[] = [];
  try {
    const queueRaw = localStorage.getItem('wv_queue');
    if (queueRaw) intakes = JSON.parse(queueRaw);
  } catch (e) {}

  const payload = {
    id: `direct-export-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'export',
    recordCounts: {
      clients: currentClients.length,
      intakes: intakes.length
    },
    clients: currentClients,
    intakes,
    platform: 'WeVerify CMS LIHTC Platform'
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `weverify-data-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Restore from a backup payload
 */
export async function restoreBackupData(backupIdOrData: string | any): Promise<{ success: boolean; message: string; count?: number }> {
  try {
    let payload: any = null;

    if (typeof backupIdOrData === 'string') {
      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupId: backupIdOrData })
      });
      if (!res.ok) throw new Error('Server restore endpoint returned error');
      payload = await res.json();
    } else {
      payload = backupIdOrData;
    }

    if (payload && Array.isArray(payload.clients)) {
      // Restore client records into store
      payload.clients.forEach((c: Client) => {
        updateClient(c.id, c);
      });
    }

    if (payload && Array.isArray(payload.intakes)) {
      localStorage.setItem('wv_queue', JSON.stringify(payload.intakes));
    }

    // Conduct an immediate verification backup after restore
    conductRoutineBackup('post_restore_checkpoint').catch(() => {});

    notify();
    return {
      success: true,
      message: `Successfully restored ${payload.clients?.length || 0} clients and ${payload.intakes?.length || 0} intakes.`,
      count: payload.clients?.length || 0
    };
  } catch (error: any) {
    console.error('Failed to restore backup:', error);
    return {
      success: false,
      message: error.message || 'Failed to restore backup'
    };
  }
}

/**
 * Initialize routine backup scheduler
 */
export function initRoutineBackupScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }

  const checkAndRunRoutine = () => {
    const cfg = getBackupConfig();
    if (!cfg.enabled) return;

    const lastTime = new Date(cfg.lastRoutineBackup).getTime();
    const now = Date.now();
    const intervalMs = (cfg.intervalMinutes || 15) * 60 * 1000;

    if (isNaN(lastTime) || now - lastTime >= intervalMs) {
      console.log('[Routine Backup Engine] Conducting scheduled routine backup...');
      conductRoutineBackup('scheduled_routine_timer').catch(e => {
        console.error('[Routine Backup Engine] Error during scheduled backup:', e);
      });
    }
  };

  // Run initial routine check after 5 seconds
  setTimeout(checkAndRunRoutine, 5000);

  // Set recurring check every 1 minute
  schedulerTimer = setInterval(checkAndRunRoutine, 60 * 1000);
}

function restartScheduler() {
  initRoutineBackupScheduler();
}

// Auto-start on module load
if (typeof window !== 'undefined') {
  initRoutineBackupScheduler();
}
