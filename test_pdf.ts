import { generateConsentPdf } from './src/services/consentPdfService.ts';
import fs from 'fs';

async function test() {
    try {
        const url = await generateConsentPdf('Test Client', '123 Test St', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        console.log("SUCCESS:", url);
    } catch (e) {
        console.error("FAILED:", e);
    }
}
test();
