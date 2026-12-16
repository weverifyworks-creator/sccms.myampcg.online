import React, { useState, useRef, useMemo } from 'react';
import { LihtcProperty, LihtcDocument, User, ManagedFile } from '../types';

interface LihtcUploadFormProps {
  onClose: () => void;
  properties: LihtcProperty[];
  onAddDocument: (docData: Omit<LihtcDocument, 'id' | 'fileId' | 'uploadDate'>, attachment: { type: 'new', file: File | null } | { type: 'existing', fileId: string }) => void;
  onAddProperty: (propertyData: Omit<LihtcProperty, 'id'>) => LihtcProperty;
  currentUser: User;
  files: ManagedFile[];
}

const LihtcUploadForm: React.FC<LihtcUploadFormProps> = ({ onClose, properties, onAddDocument, onAddProperty, currentUser, files }) => {
  const [propertyId, setPropertyId] = useState('');
  const [documentType, setDocumentType] = useState<LihtcDocument['documentType']>('TIC');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNewProperty, setShowNewProperty] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState('');
  const [newPropertyAddress, setNewPropertyAddress] = useState('');
  const [unitId, setUnitId] = useState('');
  const [lastName, setLastName] = useState('');
  const [completedTic, setCompletedTic] = useState(false);
  const [completedChecklist, setCompletedChecklist] = useState(false);
  const [allDocs, setAllDocs] = useState(false);
  const [attachmentMethod, setAttachmentMethod] = useState<'upload' | 'select'>('upload');
  const [selectedFileId, setSelectedFileId] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isNoteToFile = documentType === 'Note to File';

  const pdfFiles = useMemo(() => files.filter(f => f.type === 'application/pdf').sort((a,b) => a.name.localeCompare(b.name)), [files]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleAddProperty = () => {
    if (!newPropertyName.trim() || !newPropertyAddress.trim()) {
      alert("Please enter both a name and address for the new property.");
      return;
    }
    const newProperty = onAddProperty({ name: newPropertyName, address: newPropertyAddress });
    setPropertyId(newProperty.id);
    setShowNewProperty(false);
    setNewPropertyName('');
    setNewPropertyAddress('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!propertyId || !effectiveDate) {
        alert("Please fill out all required fields.");
        return;
    }

    if (isNoteToFile && !notes.trim()) {
        alert("Notes are required for a 'Note to File' submission.");
        return;
    }
    
    if (!isNoteToFile) {
        if (attachmentMethod === 'upload' && !file) {
            alert("Please select a file to upload.");
            return;
        }
        if (attachmentMethod === 'select' && !selectedFileId) {
            alert("Please select an existing file.");
            return;
        }
    }
    
    setIsSubmitting(true);
    const docData = {
      propertyId,
      documentType,
      effectiveDate,
      notes,
      status: 'Pending Review' as const,
      unitId: unitId || undefined,
      lastName: lastName || undefined,
      submittedByUserId: currentUser.id,
    };
    
    let attachment: { type: 'new', file: File | null } | { type: 'existing', fileId: string };

    if (isNoteToFile) {
        attachment = { type: 'new', file: null };
    } else if (attachmentMethod === 'upload') {
        attachment = { type: 'new', file: file };
    } else { // 'select'
        attachment = { type: 'existing', fileId: selectedFileId };
    }

    onAddDocument(docData, attachment);
    
    // Simulate submission and close
    setTimeout(() => {
        setIsSubmitting(false);
        onClose();
    }, 1000);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-blue-800 p-8">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New Compliance Submission</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Property*</label>
          <div className="flex gap-2 mt-1">
            <select value={propertyId} onChange={e => setPropertyId(e.target.value)} className="w-full p-2 border rounded-md bg-white" required>
              <option value="">-- Select a Property --</option>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" onClick={() => setShowNewProperty(p => !p)} className="p-2 bg-gray-200 rounded-md hover:bg-gray-300">
                {showNewProperty ? '▲' : '➕'}
            </button>
          </div>
        </div>

        {showNewProperty && (
            <div className="p-4 border rounded-md bg-gray-50 space-y-2">
                <input type="text" value={newPropertyName} onChange={e => setNewPropertyName(e.target.value)} placeholder="New Property Name" className="w-full p-2 border rounded-md" />
                <input type="text" value={newPropertyAddress} onChange={e => setNewPropertyAddress(e.target.value)} placeholder="Property Address" className="w-full p-2 border rounded-md" />
                <button type="button" onClick={handleAddProperty} className="w-full p-2 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-600">Add Property</button>
            </div>
        )}

        <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Document Type*</label>
                <select value={documentType} onChange={e => setDocumentType(e.target.value as LihtcDocument['documentType'])} className="mt-1 w-full p-2 border rounded-md bg-white">
                    <option>TIC</option>
                    <option>Lease</option>
                    <option>Initial Certification</option>
                    <option>Interim Certification</option>
                    <option>Annual Certification</option>
                    <option>Inspection</option>
                    <option>File Correction</option>
                    <option>Note to File</option>
                    <option>Other</option>
                </select>
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700">Effective Date*</label>
                <input type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} className="mt-1 w-full p-2 border rounded-md" required />
            </div>
        </div>
        {!isNoteToFile && <p className="text-xs text-gray-500">Note: Certifications require a corresponding Tenant Income Certification (TIC) to be on file for review.</p>}
        
        <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Unit ID</label>
                <input type="text" value={unitId} onChange={e => setUnitId(e.target.value)} className="mt-1 w-full p-2 border rounded-md" />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Tenant Last Name</label>
                <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="mt-1 w-full p-2 border rounded-md" />
            </div>
        </div>

        {!isNoteToFile && (
          <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attachment*</label>
              <div className="flex items-center gap-4 mb-2">
                  <label className="flex items-center">
                      <input type="radio" name="attachmentMethod" value="upload" checked={attachmentMethod === 'upload'} onChange={() => setAttachmentMethod('upload')} className="h-4 w-4 text-blue-600"/>
                      <span className="ml-2 text-sm">Upload New File</span>
                  </label>
                  <label className="flex items-center">
                      <input type="radio" name="attachmentMethod" value="select" checked={attachmentMethod === 'select'} onChange={() => setAttachmentMethod('select')} className="h-4 w-4 text-blue-600"/>
                      <span className="ml-2 text-sm">Select Existing File</span>
                  </label>
              </div>

              {attachmentMethod === 'upload' ? (
                  <div className="mt-1 p-4 border-2 border-dashed rounded-md text-center">
                      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="text-blue-600 hover:underline">
                          {file ? `Selected: ${file.name}` : 'Choose a file to upload'}
                      </button>
                  </div>
              ) : (
                  <select value={selectedFileId} onChange={e => setSelectedFileId(e.target.value)} className="w-full p-2 border rounded-md bg-white">
                      <option value="">-- Select an existing TIC/PDF --</option>
                      {pdfFiles.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
              )}
          </div>
        )}
        
        {!isNoteToFile && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Compliance Checklist*</label>
            <div className="mt-2 space-y-2 p-3 border rounded-md bg-gray-50">
              <div className="flex items-center">
                <input
                  id="completedTic"
                  name="completedTic"
                  type="checkbox"
                  checked={completedTic}
                  onChange={(e) => setCompletedTic(e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  required={!isNoteToFile}
                />
                <label htmlFor="completedTic" className="ml-3 block text-sm text-gray-900">
                  Completed TIC
                </label>
              </div>
              <div className="flex items-center">
                <input
                  id="completedChecklist"
                  name="completedChecklist"
                  type="checkbox"
                  checked={completedChecklist}
                  onChange={(e) => setCompletedChecklist(e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  required={!isNoteToFile}
                />
                <label htmlFor="completedChecklist" className="ml-3 block text-sm text-gray-900">
                  Completed File Approval Checklist
                </label>
              </div>
              <div className="flex items-center">
                <input
                  id="allDocs"
                  name="allDocs"
                  type="checkbox"
                  checked={allDocs}
                  onChange={(e) => setAllDocs(e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  required={!isNoteToFile}
                />
                <label htmlFor="allDocs" className="ml-3 block text-sm text-gray-900">
                  All supporting Documents
                </label>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">{isNoteToFile ? 'Note*' : 'Notes (optional)'}</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="mt-1 w-full p-2 border rounded-md resize-none" required={isNoteToFile}/>
        </div>

        <div className="pt-4 flex justify-end">
            <button type="submit" disabled={isSubmitting} className="py-2 px-6 bg-blue-800 text-white font-bold rounded-lg hover:bg-blue-900 disabled:bg-gray-400">
                {isSubmitting ? 'Uploading...' : 'Submit'}
            </button>
        </div>
      </form>
    </div>
  );
};

export default LihtcUploadForm;