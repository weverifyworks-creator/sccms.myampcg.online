import React, { useState, useRef, useMemo } from 'react';
import { ClientProgramProfile, LihtcProperty, LihtcDocument, User, ManagedFile } from '../types';

interface LihtcUploadFormProps {
  onClose: () => void;
  properties: LihtcProperty[];
  onAddDocument: (docData: Omit<LihtcDocument, 'id' | 'fileId' | 'uploadDate'>, attachment: { type: 'new', file: File | null } | { type: 'existing', fileId: string }) => void;
  onAddProperty: (propertyData: Omit<LihtcProperty, 'id'>) => LihtcProperty;
  currentUser: User;
  files: ManagedFile[];
  clientProfiles?: ClientProgramProfile[];
}

const LihtcUploadForm: React.FC<LihtcUploadFormProps> = ({
  onClose,
  properties,
  onAddDocument,
  onAddProperty,
  currentUser,
  files,
  clientProfiles = [],
}) => {
  const [propertyId, setPropertyId] = useState('');
  const [selectedClientFileNumber, setSelectedClientFileNumber] = useState('');
  const [documentType, setDocumentType] = useState<LihtcDocument['documentType']>('TIC');
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().split('T')[0]);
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
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isNoteToFile = documentType === 'Note to File';

  const pdfFiles = useMemo(() => files.filter(f => f.type === 'application/pdf').sort((a,b) => a.name.localeCompare(b.name)), [files]);

  const sortedProfiles = useMemo(
    () =>
      [...clientProfiles].sort((a, b) =>
        (a.clientName || a.clientFileNumber || '').localeCompare(
          b.clientName || b.clientFileNumber || ''
        )
      ),
    [clientProfiles]
  );

  const selectedProfile = useMemo(
    () => clientProfiles.find((p) => p.clientFileNumber === selectedClientFileNumber),
    [clientProfiles, selectedClientFileNumber]
  );

  const selectedProfileNeedsReplacement = useMemo(() => {
    if (!selectedProfile) return false;
    return (
      selectedProfile.status === 'Denied' ||
      selectedProfile.status === 'Not Eligible' ||
      selectedProfile.status === 'Corrections Requested'
    );
  }, [selectedProfile]);

  const handleSelectClientProfile = (cfNumber: string) => {
    setSelectedClientFileNumber(cfNumber);
    setFormError(null);
    const matched = clientProfiles.find((p) => p.clientFileNumber === cfNumber);
    if (!matched) return;
    if (matched.ticData?.unitNumber) {
      setUnitId(matched.ticData.unitNumber);
    }
    const derivedLastName =
      matched.ticData?.householdMembers?.[0]?.lastName ||
      (matched.clientName || '').trim().split(/\s+/).slice(-1)[0] ||
      '';
    if (derivedLastName) {
      setLastName(derivedLastName);
    }
    const matchedProp = properties.find(
      (pr) =>
        pr.id === matched.ticData?.propertyId ||
        pr.id === matched.programId ||
        (matched.ticData?.propertyName &&
          pr.name.toLowerCase() === matched.ticData.propertyName.toLowerCase()) ||
        (matched.programName &&
          pr.name.toLowerCase() === matched.programName.toLowerCase())
    );
    if (matchedProp) {
      setPropertyId(matchedProp.id);
    }
  };

  const findDuplicateForNewFile = (candidate: File): string | null => {
    const normName = candidate.name.trim().toLowerCase();
    const isPdf =
      candidate.type === 'application/pdf' || normName.endsWith('.pdf');
    if (!isPdf) {
      return 'Only a single Complete Packet PDF (.pdf) is allowed for compliance uploads.';
    }

    const exactDuplicate = files.find(
      (f) => f.name.trim().toLowerCase() === normName && f.size === candidate.size
    );
    if (exactDuplicate) {
      return `Duplicate attachment blocked: "${candidate.name}" (${(candidate.size / 1024).toFixed(1)} KB) is already uploaded. Compile/export a new Complete Packet PDF with your changes before uploading.`;
    }

    if (selectedProfile) {
      const currentPacketId =
        selectedProfile.combinedPacketFileId ||
        selectedProfile.generatedAttachments?.find((a) => a.isCombinedPacket)?.id;
      const currentPacket = currentPacketId
        ? files.find((f) => f.id === currentPacketId)
        : undefined;
      if (
        currentPacket &&
        currentPacket.name.trim().toLowerCase() === normName &&
        currentPacket.size === candidate.size
      ) {
        return `Duplicate attachment blocked: "${candidate.name}" is identical to the current Complete Packet PDF on this client row.`;
      }
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const picked = e.target.files[0];
      const dupMsg = findDuplicateForNewFile(picked);
      if (dupMsg) {
        setFormError(dupMsg);
        setFile(null);
        e.target.value = '';
        return;
      }
      setFile(picked);
      setFormError(null);
    }
  };

  const handleAddProperty = () => {
    if (!newPropertyName.trim() || !newPropertyAddress.trim()) {
      setFormError('Please enter both a name and address for the new property.');
      return;
    }
    setFormError(null);
    const newProperty = onAddProperty({ name: newPropertyName, address: newPropertyAddress });
    setPropertyId(newProperty.id);
    setShowNewProperty(false);
    setNewPropertyName('');
    setNewPropertyAddress('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!propertyId || !effectiveDate) {
      setFormError('Please select a Property and Effective Date.');
      return;
    }

    if (isNoteToFile && !notes.trim()) {
      setFormError("Notes are required for a 'Note to File' submission.");
      return;
    }
    
    if (!isNoteToFile) {
      if (attachmentMethod === 'upload') {
        if (!file) {
          setFormError('Please select a Complete Packet PDF file to upload.');
          return;
        }
        const dupMsg = findDuplicateForNewFile(file);
        if (dupMsg) {
          setFormError(dupMsg);
          return;
        }
      }
      if (attachmentMethod === 'select') {
        if (!selectedFileId) {
          setFormError('Please select an existing Complete Packet PDF.');
          return;
        }
        if (
          selectedProfile &&
          (selectedProfile.combinedPacketFileId === selectedFileId ||
            selectedProfile.documents?.ticId === selectedFileId)
        ) {
          setFormError(
            'Duplicate attachment blocked: that Complete Packet PDF is already attached to this client row.'
          );
          return;
        }
      }
    }
    
    setIsSubmitting(true);
    const docData: Omit<LihtcDocument, 'id' | 'fileId' | 'uploadDate'> = {
      propertyId,
      documentType,
      effectiveDate,
      notes,
      status: 'Pending Review' as const,
      unitId: unitId || undefined,
      lastName: lastName || undefined,
      submittedByUserId: currentUser.id,
      ...(selectedClientFileNumber ? { data: { clientFileNumber: selectedClientFileNumber } } : {}),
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
    
    setTimeout(() => {
        setIsSubmitting(false);
        onClose();
    }, 600);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-blue-800 p-8 max-h-[92vh] overflow-y-auto">
      <header className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Complete Packet PDF Upload</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Single combined Complete Packet PDF per client row (no duplicate or multiple attachments).
          </p>
        </div>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      {formError && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {sortedProfiles.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Client File (Replaces Entire Complete Packet on Row)
            </label>
            <select
              value={selectedClientFileNumber}
              onChange={(e) => handleSelectClientProfile(e.target.value)}
              className="mt-1 w-full p-2 border rounded-md bg-white text-sm"
            >
              <option value="">-- Optional: Select Client File # --</option>
              {sortedProfiles.map((p) => (
                <option key={p.id} value={p.clientFileNumber}>
                  {p.clientFileNumber} — {p.clientName}
                  {p.ticData?.unitNumber ? ` (Unit ${p.ticData.unitNumber})` : ''} [{p.status}]
                </option>
              ))}
            </select>
            {selectedProfile && (
              <div
                className={`mt-2 p-2.5 rounded-md border text-xs font-medium ${
                  selectedProfileNeedsReplacement
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {selectedProfileNeedsReplacement
                  ? 'Rejected / Corrections Required: upload the entire revised Complete Packet PDF containing all submitted changes. It will replace the prior packet and reset status to Pending Review.'
                  : 'Complete Packet Mode: uploading a new PDF replaces any previous packet attachment on this client row.'}
              </div>
            )}
          </div>
        )}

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
                    <option>Initial Certification</option>
                    <option>Interim Certification</option>
                    <option>Annual Certification</option>
                    <option>File Correction</option>
                    <option>Lease</option>
                    <option>Inspection</option>
                    <option>Note to File</option>
                    <option>Other</option>
                </select>
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700">Effective Date*</label>
                <input type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} className="mt-1 w-full p-2 border rounded-md" required />
            </div>
        </div>
        {!isNoteToFile && <p className="text-xs text-gray-500">All documents and changes must be compiled into one Complete Packet PDF before upload.</p>}
        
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Complete Packet PDF Attachment*</label>
              <div className="flex items-center gap-4 mb-2">
                  <label className="flex items-center">
                      <input type="radio" name="attachmentMethod" value="upload" checked={attachmentMethod === 'upload'} onChange={() => { setAttachmentMethod('upload'); setFormError(null); }} className="h-4 w-4 text-blue-600"/>
                      <span className="ml-2 text-sm">Upload New Complete Packet PDF</span>
                  </label>
                  <label className="flex items-center">
                      <input type="radio" name="attachmentMethod" value="select" checked={attachmentMethod === 'select'} onChange={() => { setAttachmentMethod('select'); setFormError(null); }} className="h-4 w-4 text-blue-600"/>
                      <span className="ml-2 text-sm">Select Existing PDF</span>
                  </label>
              </div>

              {attachmentMethod === 'upload' ? (
                  <div className="mt-1 p-4 border-2 border-dashed rounded-md text-center">
                      <input type="file" ref={fileInputRef} accept="application/pdf,.pdf" onChange={handleFileChange} className="hidden" />
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="text-blue-600 hover:underline font-medium">
                          {file ? `Complete Packet Selected: ${file.name}` : 'Choose Complete Packet PDF to upload'}
                      </button>
                  </div>
              ) : (
                  <select value={selectedFileId} onChange={e => { setSelectedFileId(e.target.value); setFormError(null); }} className="w-full p-2 border rounded-md bg-white">
                      <option value="">-- Select an existing Complete Packet PDF --</option>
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