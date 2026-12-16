
import React, { useState } from 'react';
import { IRReport } from '../types';
import { blobToBase64 } from '../services/emailService';

interface IRReportFormProps {
  onClose: () => void;
  onSubmit?: (reportData: Omit<IRReport, 'id' | 'submittedBy' | 'reportDate'>) => Promise<{success: boolean, message: string}>;
}

const IRReportForm: React.FC<IRReportFormProps> = ({ onClose, onSubmit }) => {
  const [incidentDate, setIncidentDate] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; content: string; } | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'success' | 'error' | ''>('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        setStatusType('error');
        setStatusMessage('File is too large. Maximum size is 100MB.');
        e.target.value = ''; // Reset file input
        return;
      }
      // blobToBase64 returns only the base64 part
      const base64Content = await blobToBase64(file);
      const dataUrl = `data:${file.type};base64,${base64Content}`;
      setAttachment({ name: file.name, content: dataUrl });
      setStatusMessage('');
      setStatusType('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage('Submitting...');
    setStatusType('');
    
    let result = { success: true, message: 'Incident report submitted successfully!' };
    if (typeof onSubmit === 'function') {
      result = await onSubmit({
        incidentDate,
        subject,
        details,
        attachment
      });
    }
    
    setIsSubmitting(false);
    setStatusMessage(result.message);
    setStatusType(result.success ? 'success' : 'error');

    if (result.success && !result.message.toLowerCase().includes('failed')) {
      setTimeout(() => {
        onClose();
      }, 2500);
    }
  };

  return (
    <div style={{ width: '90vw', height: 'auto', maxWidth: '800px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-red-600 flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Submit Incident Report (IR)</h1>
        <button onClick={onClose} disabled={isSubmitting} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="incidentDate" className="block text-sm font-medium text-gray-700">Date of Incident*</label>
            <input type="date" id="incidentDate" value={incidentDate} onChange={e => setIncidentDate(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500" required disabled={isSubmitting} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject / Title of Incident*</label>
            <input type="text" id="subject" value={subject} onChange={e => setSubject(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500" required disabled={isSubmitting} />
          </div>
        </div>
        <div>
          <label htmlFor="details" className="block text-sm font-medium text-gray-700">Detailed Description of Incident*</label>
          <textarea id="details" value={details} onChange={e => setDetails(e.target.value)} rows={8} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm resize-vertical focus:border-red-500 focus:ring-red-500" required disabled={isSubmitting}></textarea>
        </div>
        <div>
          <label htmlFor="attachment" className="block text-sm font-medium text-gray-700">Attachment (optional, max 100MB)</label>
          <input type="file" id="attachment" onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100" disabled={isSubmitting} />
          {attachment && <p className="text-xs text-gray-600 mt-1">Selected: {attachment.name}</p>}
        </div>
        
        {statusMessage && (
            <div className={`text-center p-3 rounded-md font-semibold text-sm ${statusType === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {statusMessage}
            </div>
        )}
        
        <div className="pt-4 flex justify-end">
          <button type="submit" disabled={isSubmitting} className="py-2 px-6 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 disabled:bg-gray-400">
            {isSubmitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default IRReportForm;
