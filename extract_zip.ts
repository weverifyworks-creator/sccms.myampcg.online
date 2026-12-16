import AdmZip from 'adm-zip';
import * as fs from 'fs';

try {
  let zipPath = '/jurisdraft-ai (1).zip';
  if (!fs.existsSync(zipPath)) {
    zipPath = 'jurisdraft-ai (1).zip';
  }
  const zip = new AdmZip(zipPath);
  zip.extractAllTo('./src/jurisdraft', true);
  console.log('Extraction complete');
} catch (e) {
  console.error('Extraction failed', e);
}
