/**
 * AMPCG Google Sheets & Compliance Review Bridge v10.3
 * Target Spreadsheet:
 *   https://docs.google.com/spreadsheets/d/1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE/edit?gid=0#gid=0
 *
 * Setup:
 *   1. Open the spreadsheet above -> Extensions -> Apps Script
 *   2. Paste this entire file into Code.gs and click Save
 *   3. Click Deploy -> New deployment -> Select type: Web app
 *   4. Execute as: Me | Who has access: Anyone -> Deploy
 *   5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *      and paste it into the Portal Footer Gear -> Google Sheets Script tab (or SHEETS_APPS_SCRIPT_URL env var).
 */
const DEFAULT_SPREADSHEET_ID = '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE';

function doGet() {
  try {
    const ss = openTargetSS(DEFAULT_SPREADSHEET_ID);
    return jsonOut({
      success: true,
      version: '10.3',
      status: 'AMPCG Sheets Bridge v10.3 Active',
      metadata: metaOf(ss),
    });
  } catch (err) {
    return jsonOut({
      success: true,
      version: '10.3',
      status: 'AMPCG Sheets Bridge v10.3 Active',
      warning: String(err),
    });
  }
}

function doOptions() {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return jsonOut({ success: false, message: 'Invalid JSON: ' + err });
  }

  try {
    switch (data.action) {
      case 'ping':
      case 'testConnection': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({
          success: true,
          version: '10.3',
          message: 'Connected to Google Spreadsheet: ' + ss.getName(),
          metadata: metaOf(ss),
        });
      }
      case 'sendEmail': {
        const opts = {
          replyTo: data.replyTo || 'ampcompliancecms@ampcgllp.com',
          name: 'AMPCG Portal Security & Compliance',
        };
        if (data.htmlBody) opts.htmlBody = data.htmlBody;
        GmailApp.sendEmail(data.to, data.subject, data.body || '', opts);
        return jsonOut({ success: true, message: 'Email dispatched via GmailApp relay.' });
      }
      case 'dmGetMetadata': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({ success: true, version: '10.3', metadata: metaOf(ss) });
      }
      case 'dmCreateWorkbook': {
        const tabs = Array.isArray(data.tabTitles) && data.tabTitles.length
          ? data.tabTitles
          : ['AMP SCCMS Queue'];
        const ss = SpreadsheetApp.create(String(data.title || 'AMPCG Portal Data Management'));
        const first = ss.getSheets()[0];
        first.setName(String(tabs[0]));
        first.setFrozenRows(1);
        for (let i = 1; i < tabs.length; i++) {
          if (!ss.getSheetByName(tabs[i])) ss.insertSheet(tabs[i]).setFrozenRows(1);
        }
        return jsonOut({ success: true, metadata: metaOf(ss) });
      }
      case 'dmReadTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, false);
        if (!s) return jsonOut({ success: false, message: 'Tab not found: ' + data.sheetTitle });
        const vals = s.getDataRange().getDisplayValues();
        const has = vals.length > 1 || (vals.length === 1 && vals[0].some(c => c !== ''));
        return jsonOut({ success: true, rows: has ? vals : [] });
      }
      case 'dmAddTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = ss.getSheetByName(data.sheetTitle) || ss.insertSheet(data.sheetTitle);
        s.setFrozenRows(1);
        return jsonOut({
          success: true,
          tab: {
            sheetId: s.getSheetId(),
            title: s.getName(),
            index: s.getIndex() - 1,
            rowCount: s.getMaxRows(),
            columnCount: s.getMaxColumns(),
          },
        });
      }
      case 'dmDeleteTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const t = ss.getSheets().find(
          s => (data.sheetId && s.getSheetId() === Number(data.sheetId)) || s.getName() === data.sheetTitle
        );
        if (!t) return jsonOut({ success: false, message: 'Tab not found' });
        ss.deleteSheet(t);
        return jsonOut({ success: true });
      }
      case 'dmOverwriteTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const rows = Array.isArray(data.rows) ? data.rows : [];
        s.clearContents();
        s.clearFormats();
        if (!rows.length) return jsonOut({ success: true, updatedRows: 0 });
        const cols = rows.reduce((m, r) => Math.max(m, r.length), 1);
        const grid = rows.map(r => {
          const a = r.map(v => (v == null ? '' : String(v)));
          while (a.length < cols) a.push('');
          return a;
        });
        s.getRange(1, 1, grid.length, cols).setValues(grid);
        s.getRange(1, 1, 1, cols).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
        s.setFrozenRows(1);
        for (let r = 1; r < grid.length; r++) styleTrafficRow(s, r + 1, grid[r], grid[0]);
        try {
          s.autoResizeColumns(1, cols);
        } catch (_resizeErr) {}
        return jsonOut({ success: true, updatedRows: grid.length, tabTitle: s.getName() });
      }
      case 'dmAppendRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const row = (data.row || []).map(v => (v == null ? '' : String(v)));
        s.appendRow(row);
        const hdr = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getDisplayValues()[0] || [];
        styleTrafficRow(s, s.getLastRow(), row, hdr);
        return jsonOut({ success: true });
      }
      case 'dmUpdateRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const r = (data.row || []).map(v => (v == null ? '' : String(v)));
        const rowNum = Number(data.rowNumber1Based);
        s.getRange(rowNum, 1, 1, r.length).setValues([r]);
        const hdr = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getDisplayValues()[0] || [];
        styleTrafficRow(s, rowNum, r, hdr);
        return jsonOut({ success: true });
      }
      case 'dmDeleteRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, false);
        if (!s) return jsonOut({ success: false, message: 'Tab not found: ' + data.sheetTitle });
        s.deleteRow(Number(data.rowNumber1Based));
        return jsonOut({ success: true });
      }
      case 'logTic': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('TIC_Logs');
        if (!sheet) {
          sheet = ss.insertSheet('TIC_Logs');
          sheet.appendRow([
            'Timestamp',
            'Property Name',
            'Unit Number',
            'Effective Date',
            'Head of Household',
            'Household Size',
            'Total Annual Income',
            'Approved By',
            'Full Data JSON',
          ]);
          sheet.setFrozenRows(1);
        }
        sheet.appendRow([
          data.timestamp || new Date().toISOString(),
          data.propertyName || '',
          data.unitNumber || '',
          data.effectiveDate || '',
          data.headOfHousehold || '',
          data.householdSize || '',
          data.totalAnnualIncome || '',
          data.approvedBy || '',
          data.fullDataJson || '',
        ]);
        return jsonOut({ success: true, message: 'TIC logged successfully.' });
      }
      case 'logSubsidySync': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('SubsidySync_Logs');
        if (!sheet) {
          sheet = ss.insertSheet('SubsidySync_Logs');
          sheet.appendRow([
            'Timestamp',
            'Property Name',
            'Unit Number',
            'Tenant Name',
            'Agent Name',
            'Packet File Name',
          ]);
          sheet.setFrozenRows(1);
        }
        sheet.appendRow([
          data.timestamp || new Date().toISOString(),
          data.propertyName || '',
          data.unitNumber || '',
          data.tenantName || '',
          data.agentName || '',
          data.packetFileName || '',
        ]);
        return jsonOut({ success: true, message: 'SubsidySync log added successfully.' });
      }
      case 'logIrReport': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('Incident Reports (IR)');
        if (!sheet) {
          sheet = ss.insertSheet('Incident Reports (IR)');
          sheet.appendRow([
            'Report ID',
            'Timestamp',
            'Incident Date',
            'Employee',
            'Property / Location',
            'Category',
            'Severity',
            'Summary',
            'Attachment',
          ]);
          sheet.setFrozenRows(1);
        }
        const rep = data.report || {};
        sheet.appendRow([
          rep.id || '',
          rep.timestamp || new Date().toISOString(),
          rep.incidentDate || '',
          rep.employeeName || '',
          rep.location || rep.propertyName || '',
          rep.category || '',
          rep.severity || '',
          rep.description || rep.summary || '',
          (rep.attachment && rep.attachment.name) || '',
        ]);
        return jsonOut({ success: true, message: 'Incident Report logged successfully.' });
      }
      case 'getSheetData': {
        const ss = openTargetSS(data.url || data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({ success: true, data: ss.getSheets()[0].getDataRange().getDisplayValues() });
      }
      default:
        return jsonOut({ success: false, message: 'Unknown action: ' + data.action });
    }
  } catch (err) {
    return jsonOut({ success: false, message: String(err) });
  }
}

function resolveSheetTab(ss, sheetTitle, createIfMissing) {
  const title = String(sheetTitle || '').trim();
  if (!title) return ss.getSheets()[0] || null;
  let sheet = ss.getSheetByName(title);
  if (sheet) return sheet;
  const lower = title.toLowerCase();
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().toLowerCase() === lower) return sheets[i];
  }
  if (lower === 'amp sccms queue') {
    const gid0 = sheets.find(s => s.getSheetId() === 0);
    if (gid0 && sheets.length === 1 && /^sheet\s*1$/i.test(gid0.getName())) {
      gid0.setName('AMP SCCMS Queue');
      return gid0;
    }
    if (gid0) return gid0;
  }
  if (createIfMissing) {
    const created = ss.insertSheet(title);
    created.setFrozenRows(1);
    return created;
  }
  return null;
}

function styleTrafficRow(s, rowNum, rowVals, headers) {
  if (rowNum < 2 || !rowVals.length) return;
  let tone = '';
  const pal = {
    red: ['#FEE2E2', '#991B1B', '#FEF2F2'],
    yellow: ['#FEF9C3', '#854D0E', '#FFFBEB'],
    green: ['#DCFCE7', '#166534', '#F0FDF4'],
  };
  const tones = rowVals.map((val, i) => {
    const rawStr = String(val || '');
    const v = rawStr.toLowerCase();
    const h = String((headers && headers[i]) || '').toLowerCase();
    if (/^=hyperlink\(/i.test(rawStr) || h.indexOf('link') !== -1 || h.indexOf('packet') !== -1 || h.indexOf('filename') !== -1 || h.indexOf('file id') !== -1 || h.indexOf('attachment id') !== -1) {
      return '';
    }
    let t = '';
    if (h.indexOf('over income') !== -1) t = v.indexOf('yes') === 0 ? 'red' : v.indexOf('no') === 0 ? 'green' : '';
    else if (/\b(denied|reject|overdue|cancel|inactive|removed|archived|over income|exceeds|correction|missing)\b/.test(v)) t = 'red';
    else if (/\b(approved|eligible|paid|completed|verified|active|signed|within limit|compliant)\b/.test(v)) t = 'green';
    else if (/\b(pending|review|awaiting|submitted|in progress|new|prospect|needs signature|sent)\b/.test(v)) t = 'yellow';
    if (t && (h.indexOf('status') !== -1 || h.indexOf('decision') !== -1 || h.indexOf('over income') !== -1 || h.indexOf('signature') !== -1)) {
      if (t === 'red') tone = 'red';
      else if (t === 'yellow' && tone !== 'red') tone = 'yellow';
      else if (t === 'green' && !tone) tone = 'green';
    }
    return t;
  });
  if (tone && pal[tone]) s.getRange(rowNum, 1, 1, rowVals.length).setBackground(pal[tone][2]);
  tones.forEach((t, c) => {
    if (t && pal[t]) s.getRange(rowNum, c + 1).setBackground(pal[t][0]).setFontColor(pal[t][1]).setFontWeight('bold');
  });
}

function openSS(idOrUrl) {
  return openTargetSS(idOrUrl);
}

function openTargetSS(idOrUrl) {
  const s = String(idOrUrl || '').trim();
  if (!s) {
    return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(DEFAULT_SPREADSHEET_ID);
  }
  const match = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return SpreadsheetApp.openById(match[1]);
  return /^https?:\/\//i.test(s) ? SpreadsheetApp.openByUrl(s) : SpreadsheetApp.openById(s);
}

function metaOf(ss) {
  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    title: ss.getName(),
    sheets: ss.getSheets().map((s, idx) => ({
      sheetId: s.getSheetId(),
      title: s.getName(),
      index: idx,
      rowCount: s.getMaxRows(),
      columnCount: s.getMaxColumns(),
    })),
  };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
