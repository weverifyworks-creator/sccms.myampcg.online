import React from 'react';
import { Paperclip, File } from 'lucide-react';

export default function AttachedDocuments() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Attached Documents</h2>
        <p className="mt-1 text-sm text-slate-500">View and manage documents attached to the AMPCAP CMS.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm ring-1 ring-slate-200 overflow-hidden p-12 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
          <Paperclip className="h-8 w-8 text-blue-500" />
        </div>
        <h3 className="text-lg font-medium text-slate-900 mb-2">No attachments currently found</h3>
        <p className="text-slate-500 max-w-sm mb-6">
          The requested attachment has not been parsed or uploaded successfully. 
          Please upload the attachment again or provide more details on what you would like to include here.
        </p>
        
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <File className="w-4 h-4 mr-2" />
          Upload Document
        </button>
      </div>
    </div>
  );
}
