import React, { useState } from 'react';
import { GrantApplication } from '../types';
import { CheckCircle2, FileStack, RefreshCw } from 'lucide-react';

interface BatchReviewProps {
  applications: GrantApplication[];
  onApproveBatch: (ids: string[]) => void;
  onCloseoutBatch: (ids: string[]) => void;
}

export function BatchReview({ applications, onApproveBatch, onCloseoutBatch }: BatchReviewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);

  const reviewableApps = applications.filter(a => a.status === 'Batch Review');
  const closeoutApps = applications.filter(a => a.status === 'Ready for Closeout');

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleApprove = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsProcessing(false);
    onApproveBatch(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const handleCloseout = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    setIsProcessing(false);
    onCloseoutBatch(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const selectedReviewApps = Array.from(selectedIds).filter(id => reviewableApps.some(a => a.id === id));
  const selectedCloseoutApps = Array.from(selectedIds).filter(id => closeoutApps.some(a => a.id === id));

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
        <h3 className="font-semibold text-gray-800 flex items-center gap-2">
          <FileStack className="w-5 h-5 text-indigo-600" />
          Batch Operations
        </h3>
        <div className="flex gap-3">
          <button
            disabled={selectedReviewApps.length === 0 || isProcessing}
            onClick={handleApprove}
            className="px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Approve {selectedReviewApps.length > 0 ? `(${selectedReviewApps.length})` : ''}
          </button>
          
          <button
            disabled={selectedCloseoutApps.length === 0 || isProcessing}
            onClick={handleCloseout}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            IDIS Closeout {selectedCloseoutApps.length > 0 ? `(${selectedCloseoutApps.length})` : ''}
          </button>
        </div>
      </div>
      
      <div className="p-0">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="p-4 w-12">
                <input
                  type="checkbox"
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds(new Set([...reviewableApps, ...closeoutApps].map(a => a.id)));
                    } else {
                      setSelectedIds(new Set());
                    }
                  }}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300"
                />
              </th>
              <th className="p-4">Applicant</th>
              <th className="p-4">Type</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Current Status</th>
            </tr>
          </thead>
          <tbody>
            {[...reviewableApps, ...closeoutApps].map(app => (
              <tr key={app.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="p-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(app.id)}
                    onChange={() => toggleSelect(app.id)}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300"
                  />
                </td>
                <td className="p-4 font-medium text-gray-900">{app.applicantName}</td>
                <td className="p-4 text-gray-500">{app.grantType}</td>
                <td className="p-4 text-gray-900">${app.amount.toLocaleString()}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    app.status === 'Batch Review' ? 'bg-indigo-100 text-indigo-800' : 'bg-orange-100 text-orange-800'
                  }`}>
                    {app.status}
                  </span>
                </td>
              </tr>
            ))}
            {reviewableApps.length === 0 && closeoutApps.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-500">
                  No applications pending batch review or closeout.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
