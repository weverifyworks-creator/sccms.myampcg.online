import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import {
  getSheetData,
  getSheetsBackendStatus,
  getSpreadsheetMetadata,
  parseSpreadsheetId,
  readSheetValues,
} from '../services/sheetsService';
import { generateSummaryFromSheetData } from '../services/geminiService';

interface SheetSummaryGeneratorProps {
  onClose: () => void;
}

const SheetSummaryGenerator: React.FC<SheetSummaryGeneratorProps> = ({ onClose }) => {
  const { state } = useData();
  const [sheetUrl, setSheetUrl] = useState(state?.linkedGoogleSheetId || '');
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!sheetUrl.trim()) {
      setError('Please enter a Google Sheets link or Spreadsheet ID.');
      return;
    }

    setIsLoading(true);
    setError('');
    setSummary('');

    try {
      let sheetDataString = '';
      const parsedId = parseSpreadsheetId(sheetUrl);
      const status = await getSheetsBackendStatus();

      if (status.serviceAccountConfigured && parsedId) {
        const { metadata } = await getSpreadsheetMetadata(
          { mode: 'service-account' },
          parsedId
        );
        const firstTab = metadata.sheets[0]?.title;
        if (!firstTab) {
          throw new Error('This Google Spreadsheet has no readable worksheet tabs.');
        }
        const rows = await readSheetValues(
          { mode: 'service-account' },
          metadata.spreadsheetId,
          firstTab
        );
        if (!rows || rows.length === 0) {
          throw new Error(`Worksheet "${firstTab}" is empty.`);
        }
        sheetDataString = rows.map((row) => row.join(',')).join('\n');
      } else if (state?.sheetsServiceEndpoint) {
        const sheetResult = await getSheetData(state.sheetsServiceEndpoint, sheetUrl);
        if (sheetResult.success && sheetResult.data) {
          sheetDataString = Array.isArray(sheetResult.data)
            ? sheetResult.data.map((row: any[]) => row.join(',')).join('\n')
            : String(sheetResult.data);
        } else {
          // Fall back to direct shared sheet read if Apps Script couldn't access it
          const { initialRows } = await getSpreadsheetMetadata(
            { mode: 'public-read' },
            sheetUrl
          );
          if (!initialRows || initialRows.length === 0) {
            throw new Error(sheetResult.message || 'Unable to read spreadsheet.');
          }
          sheetDataString = initialRows.map((row) => row.join(',')).join('\n');
        }
      } else {
        const { initialRows } = await getSpreadsheetMetadata(
          { mode: 'public-read' },
          sheetUrl
        );
        if (!initialRows || initialRows.length === 0) {
          throw new Error('No rows found in this spreadsheet.');
        }
        sheetDataString = initialRows.map((row) => row.join(',')).join('\n');
      }

      const generatedSummary = await generateSummaryFromSheetData(sheetDataString);
      setSummary(generatedSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setSheetUrl('');
    setSummary('');
    setError('');
  };

  return (
    <div
      style={{ width: '800px', resize: 'both', overflow: 'hidden' }}
      className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 border-t-8 border-emerald-700 flex flex-col max-h-[90vh]"
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-slate-900">Generate Sheet Summary</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
        >
          &times;
        </button>
      </div>

      {!summary ? (
        <div className="flex-1 flex flex-col space-y-4">
          <p className="text-sm text-slate-700">
            Enter a Google Sheets URL or Spreadsheet ID to summarize its first worksheet tab via your configured Apps Script bridge or shared sheet link.
          </p>
          <input
            value={sheetUrl}
            onChange={(e) => setSheetUrl(e.target.value)}
            placeholder="Paste Google Sheets link or Spreadsheet ID here..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono text-sm"
            disabled={isLoading}
          />
          {error && <p className="text-rose-700 text-xs font-medium">{error}</p>}
          <button
            type="button"
            onClick={handleGenerate}
            className="w-full py-3 px-6 rounded-lg font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors disabled:bg-emerald-300"
            disabled={isLoading}
          >
            {isLoading ? 'Generating...' : 'Generate Summary'}
          </button>
        </div>
      ) : (
        <>
          <div
            id="generated-sheet-summary"
            className="flex-1 overflow-y-auto mt-4 p-4 bg-gray-50 rounded-lg border"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-2">Generated Summary</h3>
            <pre className="whitespace-pre-wrap font-sans text-slate-900 text-sm">
              {summary}
            </pre>
          </div>
          <div className="mt-4 flex justify-end gap-4">
            <button
              type="button"
              onClick={handleReset}
              className="py-2 px-6 bg-gray-200 text-slate-900 font-semibold rounded-lg hover:bg-gray-300"
            >
              New Summary
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default SheetSummaryGenerator;
