import AdmZip from 'adm-zip';

try {
  const zip = new AdmZip('/jurisdraft-ai (1).zip');
  zip.extractAllTo('/tmp/jurisdraft', true);
  console.log('Extraction complete');
} catch (e) {
  console.error('Extraction failed', e);
}
