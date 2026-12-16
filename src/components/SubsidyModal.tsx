import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Subsidy } from '../types';
import { X, Building2, Calendar, DollarSign, FileText, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { RiskBadge } from './RiskBadge';
import { formatCurrency, formatDate } from '../data';

interface Props {
  subsidy: Subsidy | null;
  onClose: () => void;
}

export function SubsidyModal({ subsidy, onClose }: Props) {
  if (!subsidy) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-start justify-between p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-mono text-slate-500">{subsidy.id}</span>
                <StatusBadge status={subsidy.status} />
                <RiskBadge level={subsidy.riskLevel} />
              </div>
              <h2 className="text-xl font-semibold text-slate-900">{subsidy.name}</h2>
              <div className="flex items-center gap-2 mt-2 text-slate-600">
                <Building2 className="w-4 h-4" />
                <span className="text-sm">{subsidy.recipient}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="overflow-y-auto p-6 space-y-8">
            {/* Key Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-xs font-medium uppercase tracking-wider">Amount</span>
                </div>
                <div className="text-lg font-semibold text-slate-900">{formatCurrency(subsidy.amount)}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs font-medium uppercase tracking-wider">Awarded</span>
                </div>
                <div className="text-lg font-semibold text-slate-900">{formatDate(subsidy.awardedDate)}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs font-medium uppercase tracking-wider">Deadline</span>
                </div>
                <div className="text-lg font-semibold text-slate-900">{formatDate(subsidy.deadline)}</div>
              </div>
            </div>

            {/* Documents */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">Required Documents</h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <ul className="divide-y divide-slate-100">
                  {subsidy.documents.map(doc => (
                    <li key={doc.id} className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 text-slate-600 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                          {doc.uploadedAt && (
                            <p className="text-xs text-slate-500 mt-0.5">Uploaded {formatDate(doc.uploadedAt)}</p>
                          )}
                        </div>
                      </div>
                      <div>
                        {doc.status === 'Approved' && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><CheckCircle2 className="w-4 h-4"/> Approved</span>}
                        {doc.status === 'Submitted' && <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600"><Clock className="w-4 h-4"/> Submitted</span>}
                        {doc.status === 'Rejected' && <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600"><XCircle className="w-4 h-4"/> Rejected</span>}
                        {doc.status === 'Missing' && <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600"><AlertCircle className="w-4 h-4"/> Missing</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Activity */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">Recent Activity</h3>
              <div className="relative border-l-2 border-slate-100 ml-3 space-y-6">
                {subsidy.recentActivity.map((activity, index) => (
                  <div key={activity.id} className="relative pl-6">
                    <div className="absolute w-3 h-3 bg-white border-2 border-slate-300 rounded-full -left-[7px] top-1.5" />
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1">
                      <p className="text-sm font-medium text-slate-900">{activity.action}</p>
                      <span className="text-xs text-slate-500">{formatDate(activity.date)}</span>
                    </div>
                    <p className="text-xs text-slate-500">by {activity.actor}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Footer actions */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-2xl shrink-0">
             <button className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
               Request Update
             </button>
             <button className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors shadow-sm">
               Review Compliance
             </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
