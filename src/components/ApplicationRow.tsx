import React, { useState } from 'react';
import { GrantApplication, AppStatus } from '../types';
import { ShieldCheck, UploadCloud, CheckCircle2, AlertCircle, FileStack, RefreshCw } from 'lucide-react';

interface ApplicationRowProps {
  app: GrantApplication;
  onVerifySam: (id: string) => Promise<void>;
  onSubmitGrantsGov: (id: string) => Promise<void>;
  onBatchSelect?: (id: string, selected: boolean) => void;
  isSelected?: boolean;
}

export function ApplicationRow({ app, onVerifySam, onSubmitGrantsGov, onBatchSelect, isSelected }: ApplicationRowProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVerify = async () => {
    setIsVerifying(true);
    await onVerifySam(app.id);
    setIsVerifying(false);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    await onSubmitGrantsGov(app.id);
    setIsSubmitting(false);
  };

  const getStatusBadge = (status: AppStatus) => {
    switch (status) {
      case 'SAM Verification Pending':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">Pending SAM</span>;
      case 'SAM Verified':
      case 'Grants.gov Submission Pending':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">Ready to Submit</span>;
      case 'Submitted to Grants.gov':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">Submitted</span>;
      case 'Batch Review':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-indigo-100 text-indigo-800">Batch Review</span>;
      case 'Ready for Closeout':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">Pending IDIS Closeout</span>;
      case 'Closed in IDIS':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Closed</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
      <td className="p-4">
        {onBatchSelect && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onBatchSelect(app.id, e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
        )}
      </td>
      <td className="p-4">
        <div className="font-medium text-gray-900">{app.applicantName}</div>
        <div className="text-xs text-gray-500 font-mono mt-0.5">{app.id}</div>
        {app.clientName && (
          <div className="text-xs text-blue-600 mt-1 flex items-center gap-1 bg-blue-50 w-max px-2 py-0.5 rounded-full">
            Client: {app.clientName} {app.clientId ? `(${app.clientId})` : ''}
          </div>
        )}
      </td>
      <td className="p-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm">{app.uei}</span>
          {app.samStatus === 'Active' && <ShieldCheck className="w-4 h-4 text-green-500" />}
          {app.samStatus === 'Excluded' && <AlertCircle className="w-4 h-4 text-red-500" />}
        </div>
      </td>
      <td className="p-4">
        <div className="text-sm text-gray-900">{app.grantType}</div>
        <div className="text-xs text-gray-500">${app.amount.toLocaleString()}</div>
      </td>
      <td className="p-4">
        {getStatusBadge(app.status)}
      </td>
      <td className="p-4">
        <div className="flex items-center gap-2">
          {app.status === 'SAM Verification Pending' && (
            <button
              onClick={handleVerify}
              disabled={isVerifying}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {isVerifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Verify SAM
            </button>
          )}
          {app.status === 'Grants.gov Submission Pending' && (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50"
            >
              {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              Submit to Grants.gov
            </button>
          )}
          {app.status === 'Submitted to Grants.gov' && (
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-green-500" /> Awaiting Review
            </span>
          )}
           {(app.status === 'Batch Review' || app.status === 'Ready for Closeout' || app.status === 'Closed in IDIS') && (
              <span className="text-xs text-gray-500 font-mono">
                {app.submissionId}
              </span>
           )}
        </div>
      </td>
    </tr>
  );
}
