/**
 * AMPCG Portal Unified Backend Script v9.3
 * 
 * CHANGE LOG:
 * - Upgraded dispatch engine to GmailApp for better anti-spam compliance.
 * - Added detailed JSON response payloads for all operations.
 */

const CONFIG = {
  IR_SHEET_NAME: 'Incident Reports',
  TIC_SHEET_NAME: 'TICs',
  LEAD_SHEET_NAME: 'Leads',
  INBOX_SHEET_NAME: 'Inbox',
  SENT_SHEET_NAME: 'Sent',
  CITATION_SHEET_NAME: 'Citations',
  ENFORCEMENT_SHEET_NAME: 'Enforcement Ledger',
  STATE_FILENAME: 'ampcg_portal_state.json',
  ADMIN_EMAIL: 'ampcompliancecms@ampcgllp.com',
};

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return createResponse({ success: false, message: 'Invalid JSON payload: ' + err.toString() });
  }

  const action = data.action;

  try {
    switch (action) {
      case 'saveState':
        return handleSaveState(data.stateJson);
      case 'loadState':
        return handleLoadState();
      case 'sendEmail':
        return handleSendEmail(data);
      case 'logCitation':
        return handleLogCitation(data.citation);
      case 'getInbox':
        return handleGetMessages('inbox');
      case 'getSent':
        return handleGetMessages('sent');
      case 'logIrReport':
        return handleLogIrReport(data.report);
      case 'logTic':
        return handleLogTic(data);
      case 'clientIntake':
        return handleClientIntake(data);
      case 'getSheetData':
        return handleGetSheetData(data.url);
      case 'dmGetMetadata':
        return handleDmGetMetadata(data);
      case 'dmCreateWorkbook':
        return handleDmCreateWorkbook(data);
      case 'dmReadTab':
        return handleDmReadTab(data);
      case 'dmAddTab':
        return handleDmAddTab(data);
      case 'dmDeleteTab':
        return handleDmDeleteTab(data);
      case 'dmOverwriteTab':
        return handleDmOverwriteTab(data);
      case 'dmAppendRow':
        return handleDmAppendRow(data);
      case 'dmUpdateRow':
        return handleDmUpdateRow(data);
      case 'dmDeleteRow':
        return handleDmDeleteRow(data);
      default:
        return createResponse({ success: false, message: 'Unknown action: ' + action });
    }
  } catch (error) {
    console.error('Action Error:', error);
    return createResponse({ success: false, message: 'Backend execution failed: ' + error.toString() });
  }
}

function handleSaveState(jsonString) {
  const folder = getAppFolder();
  const files = folder.getFilesByName(CONFIG.STATE_FILENAME);
  
  if (files.hasNext()) {
    const file = files.next();
    file.setContent(jsonString);
  } else {
    folder.createFile(CONFIG.STATE_FILENAME, jsonString);
  }
  
  return createResponse({ success: true, message: 'System state synced to Cloud Storage' });
}

function handleLoadState() {
  const folder = getAppFolder();
  const files = folder.getFilesByName(CONFIG.STATE_FILENAME);
  
  if (files.hasNext()) {
    const content = files.next().getBlob().getDataAsString();
    return createResponse({ success: true, data: JSON.parse(content) });
  } else {
    return createResponse({ success: false, message: 'No cloud state found' });
  }
}

function cleanB64(str) {
  if (!str) return '';
  let s = typeof str === 'string' ? str : String(str);
  if (s.indexOf('base64,') !== -1) {
    s = s.split('base64,')[1];
  }
  return s.replace(/[\r\n\s]+/g, '');
}

function handleSendEmail(data) {
  const options = {
    replyTo: data.replyTo || CONFIG.ADMIN_EMAIL,
    bcc: data.bcc,
    cc: data.cc,
    name: 'AMPCG Client Support',
    attachments: []
  };

  if (data.htmlBody) {
    options.htmlBody = data.htmlBody;
  }

  const rawAtts = data.attachments && Array.isArray(data.attachments) && data.attachments.length > 0
    ? data.attachments
    : (data.attachment ? [data.attachment] : []);

  rawAtts.forEach(att => {
    if (att && att.content) {
      try {
        const cleanContent = cleanB64(att.content);
        if (cleanContent) {
          const blob = Utilities.newBlob(
            Utilities.base64Decode(cleanContent),
            att.mimeType || 'application/pdf',
            att.filename || 'attachment.pdf'
          );
          options.attachments.push(blob);
        }
      } catch (err) {
        console.error("Failed to decode attachment in Code.gs:", err);
      }
    }
  });

  try {
    // Upgraded from MailApp to GmailApp for better deliverability
    GmailApp.sendEmail(data.to, data.subject, data.body || 'Please see attached document.', options);
    return createResponse({ success: true, message: 'Email successfully dispatched via Relay Node.' });
  } catch (e) {
    console.error("GmailApp Send Error:", e);
    return createResponse({ success: false, message: 'Mail Protocol Error: ' + e.toString() });
  }
}

function handleGetMessages(type) {
  const emails = [];
  try {
    let threads = [];
    if (type === 'sent') {
      const messages = GmailApp.getSentMessages();
      messages.slice(0, 50).forEach(msg => {
        emails.push({
          id: msg.getId(),
          from: msg.getFrom(),
          to: msg.getTo(),
          subject: msg.getSubject() || '(No Subject)',
          body: msg.getPlainBody(),
          timestamp: msg.getDate().toISOString(),
          read: true
        });
      });
    } else {
      threads = GmailApp.getInboxThreads(0, 50);
      threads.forEach(thread => {
        try {
          const msgs = thread.getMessages();
          if (msgs && msgs.length > 0) {
            const msg = msgs[msgs.length - 1];
            emails.push({
              id: msg.getId(),
              from: msg.getFrom(),
              to: msg.getTo(),
              subject: msg.getSubject() || '(No Subject)',
              body: msg.getPlainBody(),
              timestamp: msg.getDate().toISOString(),
              read: !thread.isUnread()
            });
          }
        } catch (msgErr) {
          console.error("Thread process error", msgErr);
        }
      });
    }
    return createResponse({ success: true, data: emails });
  } catch (err) {
    console.error("Mail fetch error", err);
    return createResponse({ success: false, message: 'Gmail Connection Error: ' + err.toString(), data: [] });
  }
}

function handleLogCitation(cit) {
  const sheet = getOrCreateSheet(CONFIG.CITATION_SHEET_NAME, ['ID', 'Timestamp', 'User ID', 'Issued By', 'Category', 'Severity', 'Description']);
  sheet.appendRow([
    cit.id,
    cit.timestamp,
    cit.userId,
    cit.issuedByName,
    cit.category,
    cit.severity,
    cit.description
  ]);
  return createResponse({ success: true, message: 'Citation record archived.' });
}

function handleLogIrReport(report) {
  const sheet = getOrCreateSheet(CONFIG.IR_SHEET_NAME, ['ID', 'Report Date', 'Incident Date', 'Subject', 'Details', 'Submitted By']);
  sheet.appendRow([
    report.id,
    report.reportDate,
    report.incidentDate,
    report.subject,
    report.details,
    report.submittedBy
  ]);
  return createResponse({ success: true, message: 'IR Report logged' });
}

function handleLogTic(data) {
  const sheet = getOrCreateSheet(CONFIG.TIC_SHEET_NAME, ['Timestamp', 'Property', 'Unit', 'Effective Date', 'Head of Household', 'Income']);
  sheet.appendRow([
    data.timestamp,
    data.propertyName,
    data.unitNumber,
    data.effectiveDate,
    data.headOfHousehold,
    data.totalAnnualIncome
  ]);
  return createResponse({ success: true, message: 'TIC logged' });
}

function handleClientIntake(data) {
  const sheet = getOrCreateSheet(CONFIG.LEAD_SHEET_NAME, ['Timestamp', 'Full Name', 'Company', 'Email', 'Phone', 'Budget']);
  sheet.appendRow([
    new Date(),
    data.fullName,
    data.companyName,
    data.email,
    data.phone,
    data.budget
  ]);
  return createResponse({ success: true, message: 'Lead logged' });
}

function handleGetSheetData(url) {
  try {
    const ss = SpreadsheetApp.openByUrl(url);
    const sheet = ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    return createResponse({ success: true, data: data });
  } catch (e) {
    return createResponse({ success: false, message: 'Failed to retrieve sheet data: ' + e.toString() });
  }
}

function getAppFolder() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const file = DriveApp.getFileById(ss.getId());
  const parents = file.getParents();
  if (parents.hasNext()) {
    return parents.next();
  }
  return DriveApp.getRootFolder();
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f3f3f3');
  }
  return sheet;
}

function createResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function openTargetSpreadsheet_(urlOrId) {
  const raw = String(urlOrId || '').trim();
  if (!raw) {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (!active) throw new Error('Provide a Google Sheets URL or Spreadsheet ID.');
    return active;
  }
  if (/^https?:\/\//i.test(raw)) {
    return SpreadsheetApp.openByUrl(raw);
  }
  return SpreadsheetApp.openById(raw);
}

function serializeSpreadsheetMeta_(ss) {
  const sheets = ss.getSheets().map((s, idx) => ({
    sheetId: s.getSheetId(),
    title: s.getName(),
    index: idx,
    rowCount: s.getMaxRows(),
    columnCount: s.getMaxColumns(),
  }));
  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    title: ss.getName(),
    sheets: sheets,
  };
}

function handleDmGetMetadata(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  return createResponse({ success: true, metadata: serializeSpreadsheetMeta_(ss) });
}

function handleDmCreateWorkbook(data) {
  const title = String(data.title || 'AMPCG Portal Data Management').trim();
  const tabTitles = Array.isArray(data.tabTitles) && data.tabTitles.length > 0 ? data.tabTitles : ['Data'];
  const ss = SpreadsheetApp.create(title);
  const firstSheet = ss.getSheets()[0];
  firstSheet.setName(String(tabTitles[0]).trim() || 'Data');
  firstSheet.setFrozenRows(1);
  for (let i = 1; i < tabTitles.length; i++) {
    const tabName = String(tabTitles[i] || '').trim();
    if (tabName && !ss.getSheetByName(tabName)) {
      const s = ss.insertSheet(tabName);
      s.setFrozenRows(1);
    }
  }
  return createResponse({ success: true, metadata: serializeSpreadsheetMeta_(ss) });
}

function handleDmReadTab(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const sheet = ss.getSheetByName(String(data.sheetTitle || '').trim());
  if (!sheet) {
    return createResponse({ success: false, message: 'Worksheet tab not found: ' + data.sheetTitle });
  }
  const values = sheet.getDataRange().getDisplayValues();
  const hasContent = values.length > 1 || (values.length === 1 && values[0].some(c => String(c || '') !== ''));
  return createResponse({ success: true, rows: hasContent ? values : [] });
}

function handleDmAddTab(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const tabTitle = String(data.sheetTitle || '').trim();
  if (!tabTitle) return createResponse({ success: false, message: 'Tab title is required.' });
  const existing = ss.getSheetByName(tabTitle);
  const sheet = existing || ss.insertSheet(tabTitle);
  sheet.setFrozenRows(1);
  return createResponse({
    success: true,
    tab: {
      sheetId: sheet.getSheetId(),
      title: sheet.getName(),
      index: sheet.getIndex() - 1,
      rowCount: sheet.getMaxRows(),
      columnCount: sheet.getMaxColumns(),
    },
  });
}

function handleDmDeleteTab(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const target = ss.getSheets().find(s =>
    (data.sheetId && s.getSheetId() === Number(data.sheetId)) ||
    (data.sheetTitle && s.getName() === String(data.sheetTitle))
  );
  if (!target) return createResponse({ success: false, message: 'Tab not found.' });
  if (ss.getSheets().length <= 1) return createResponse({ success: false, message: 'At least one tab must remain.' });
  ss.deleteSheet(target);
  return createResponse({ success: true });
}

function classifyCellColor_(val, header) {
  const v = String(val || '').trim().toLowerCase();
  const h = String(header || '').trim().toLowerCase();
  if (!v) return null;

  if (h.indexOf('over income') !== -1 || h.indexOf('over-income') !== -1) {
    if (v.indexOf('yes') === 0 || v.indexOf('over') !== -1) return 'red';
    if (v.indexOf('no') === 0 || v.indexOf('within') !== -1) return 'green';
  }
  if (h.indexOf('signature') !== -1) {
    if (v.indexOf('signed') !== -1 || v.indexOf('complete') !== -1) return 'green';
    if (v.indexOf('pending') !== -1 || v.indexOf('needed') !== -1 || v.indexOf('partial') !== -1) return 'yellow';
    if (v.indexOf('missing') !== -1 || v.indexOf('unsigned') !== -1 || v === 'no') return 'red';
  }
  if (/\b(denied|reject|rejected|not eligible|overdue|cancel|cancelled|inactive|removed|archived|over income|exceeds|missing|urgent|suspended|missing clock-out)\b/.test(v)) {
    return 'red';
  }
  if (/\b(approved|eligible|paid|completed|completed shift|complete|verified|active|all signed|signed|within limit|compliant|accepted|resolved)\b/.test(v)) {
    return 'green';
  }
  if (/\b(pending|review|awaiting|correction|corrections|submitted|in progress|new|prospect|contacted|needs signature|sent|interim|recertification|clocked in)\b/.test(v)) {
    return 'yellow';
  }
  return null;
}

function applyRowTrafficFormatting_(sheet, rowNum1Based, rowValues, headers) {
  if (!sheet || rowNum1Based < 2 || !Array.isArray(rowValues) || rowValues.length === 0) return;
  let rowTone = null;
  let primaryStatusTone = null;
  const cellTones = rowValues.map((val, idx) => {
    const h = headers && headers[idx] ? String(headers[idx]).toLowerCase() : '';
    const tone = classifyCellColor_(val, h);
    if ((h === 'status' || h === 'packet status' || h === 'shift status' || h === 'compliance decision' || h.indexOf('status') !== -1) && tone && !primaryStatusTone) {
      primaryStatusTone = tone;
    }
    const isKeyCol = h.indexOf('decision') !== -1 || h.indexOf('over income') !== -1 || h.indexOf('signature') !== -1 || h.indexOf('submitted') !== -1;
    if (isKeyCol && tone) {
      if (tone === 'red') rowTone = 'red';
      else if (tone === 'yellow' && rowTone !== 'red') rowTone = 'yellow';
      else if (tone === 'green' && !rowTone) rowTone = 'green';
    }
    return tone;
  });
  if (primaryStatusTone) {
    rowTone = primaryStatusTone;
  }

  const palette = {
    red: { bg: '#FECACA', fg: '#991B1B', rowBg: '#FEE2E2' },
    yellow: { bg: '#FDE68A', fg: '#854D0E', rowBg: '#FEF3C7' },
    green: { bg: '#BBF7D0', fg: '#166534', rowBg: '#DCFCE7' },
  };

  const rowRange = sheet.getRange(rowNum1Based, 1, 1, rowValues.length);
  if (rowTone && palette[rowTone]) {
    rowRange.setBackground(palette[rowTone].rowBg).setFontColor('#0F172A');
  } else {
    rowRange.setBackground('#FFFFFF').setFontColor('#0F172A');
  }

  for (let c = 0; c < cellTones.length; c++) {
    const t = cellTones[c];
    if (t && palette[t]) {
      sheet.getRange(rowNum1Based, c + 1).setBackground(palette[t].bg).setFontColor(palette[t].fg).setFontWeight('bold');
    }
  }
}

function handleDmOverwriteTab(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const sheet = ss.getSheetByName(String(data.sheetTitle || '').trim());
  if (!sheet) return createResponse({ success: false, message: 'Tab not found: ' + data.sheetTitle });
  const rows = Array.isArray(data.rows) ? data.rows : [];
  sheet.clearContents();
  sheet.clearFormats();
  if (rows.length === 0) return createResponse({ success: true, updatedRows: 0 });
  const maxCols = rows.reduce((m, r) => Math.max(m, Array.isArray(r) ? r.length : 0), 1);
  const normalized = rows.map(r => {
    const arr = Array.isArray(r) ? r.map(v => (v == null ? '' : String(v))) : [];
    while (arr.length < maxCols) arr.push('');
    return arr;
  });
  sheet.getRange(1, 1, normalized.length, maxCols).setValues(normalized);
  sheet.getRange(1, 1, 1, maxCols).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);

  const headers = normalized[0] || [];
  for (let r = 1; r < normalized.length; r++) {
    applyRowTrafficFormatting_(sheet, r + 1, normalized[r], headers);
  }
  try {
    sheet.autoResizeColumns(1, Math.min(maxCols, 18));
  } catch (resizeErr) {}
  return createResponse({ success: true, updatedRows: normalized.length });
}

function handleDmAppendRow(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const sheet = ss.getSheetByName(String(data.sheetTitle || '').trim());
  if (!sheet) return createResponse({ success: false, message: 'Tab not found: ' + data.sheetTitle });
  const row = Array.isArray(data.row) ? data.row.map(v => (v == null ? '' : String(v))) : [];
  sheet.appendRow(row);
  const lastRow = sheet.getLastRow();
  const headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getDisplayValues()[0] || [];
  applyRowTrafficFormatting_(sheet, lastRow, row, headers);
  return createResponse({ success: true });
}

function handleDmUpdateRow(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const sheet = ss.getSheetByName(String(data.sheetTitle || '').trim());
  if (!sheet) return createResponse({ success: false, message: 'Tab not found: ' + data.sheetTitle });
  const rowNum = Number(data.rowNumber1Based);
  const row = Array.isArray(data.row) ? data.row.map(v => (v == null ? '' : String(v))) : [];
  if (!rowNum || rowNum < 1 || row.length === 0) {
    return createResponse({ success: false, message: 'Valid row number and values are required.' });
  }
  sheet.getRange(rowNum, 1, 1, row.length).setValues([row]);
  const headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getDisplayValues()[0] || [];
  applyRowTrafficFormatting_(sheet, rowNum, row, headers);
  return createResponse({ success: true });
}

function handleDmDeleteRow(data) {
  const ss = openTargetSpreadsheet_(data.spreadsheetUrlOrId);
  const target = ss.getSheets().find(s =>
    (data.sheetId && s.getSheetId() === Number(data.sheetId)) ||
    (data.sheetTitle && s.getName() === String(data.sheetTitle))
  );
  if (!target) return createResponse({ success: false, message: 'Tab not found.' });
  const rowNum = Number(data.rowNumber1Based);
  if (!rowNum || rowNum < 1) return createResponse({ success: false, message: 'Invalid row number.' });
  target.deleteRow(rowNum);
  return createResponse({ success: true });
}

function doGet(e) {
  return createResponse({ success: true, status: 'AMPCG Portal Sheets Bridge v10.1 Active' });
}