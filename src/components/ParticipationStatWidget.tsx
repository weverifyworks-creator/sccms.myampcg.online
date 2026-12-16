import React from 'react';
import { Award, ShieldCheck, Activity, CheckCircle, Clock, AlertTriangle, XCircle, Sparkles } from 'lucide-react';
import { Client } from '../types';

interface ParticipationStatWidgetProps {
  client: Client;
  variant?: 'card-corner' | 'header-badge' | 'full';
  className?: string;
}

export const ParticipationStatWidget: React.FC<ParticipationStatWidgetProps> = ({
  client,
  variant = 'card-corner',
  className = ''
}) => {
  // Determine participation status
  const isApproved = client.status === 'approved';
  const isDenied = client.status === 'denied' || client.status === 'over income' || (client.status as any) === 'over_income';
  const isNeedsReview = client.status === 'needs_review';

  const defaultItemsPassed = [
    client.ticStatus === 'verified',
    client.w9Status === 'verified',
    client.samVerification?.status === 'passed',
    client.hudVerification?.status === 'passed'
  ].filter(Boolean).length;

  const generatedItems = client.generatedChecklistItems || [];
  const generatedPassed = generatedItems.filter(i => i.passed).length;
  const totalPassed = defaultItemsPassed + generatedPassed;
  const totalItems = 4 + generatedItems.length;

  // Rate calculation
  const calculatedRate = client.participationRate 
    ? client.participationRate 
    : isApproved 
      ? 100 
      : isDenied 
        ? 15 
        : Math.max(30, Math.round((totalPassed / totalItems) * 100));

  // Participation Status text
  const statusText = client.participationStatus
    ? client.participationStatus
    : isApproved 
      ? 'Active Participant' 
      : isDenied 
        ? 'Participation Suspended' 
        : isNeedsReview 
          ? 'Under Compliance Review' 
          : 'Pending Onboarding';

  // Tier designation
  const tierText = isApproved 
    ? 'Tier 1 • Compliant' 
    : isDenied 
      ? 'Non-Compliant' 
      : calculatedRate >= 70 
        ? 'Tier 2 • Conditional' 
        : 'In Audit Queue';

  // Primary programs
  const programs = client.programs && client.programs.length > 0
    ? client.programs
    : [client.program || 'HUD Section 8'];

  const primaryProgram = programs[0];
  const additionalProgramsCount = programs.length - 1;

  if (variant === 'card-corner') {
    return (
      <div className={`text-right ${className}`}>
        <div className="flex items-center justify-end space-x-1.5 mb-1">
          <Activity className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
            Participation Stat
          </span>
        </div>
        
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs transition-all bg-gradient-to-r from-teal-50 to-indigo-50 border-teal-200 text-teal-900">
          <span className={`w-2 h-2 rounded-full ${
            isApproved ? 'bg-emerald-500 animate-pulse' :
            isDenied ? 'bg-rose-500' : 'bg-amber-500 animate-ping'
          }`} />
          <span className="font-extrabold">{statusText}</span>
          <span className="text-teal-700 bg-teal-200/60 px-1.5 py-0.2 rounded-md text-[10px]">
            {calculatedRate}%
          </span>
        </div>

        <div className="text-[10px] text-slate-500 font-semibold mt-1">
          <span>{primaryProgram}</span>
          {additionalProgramsCount > 0 && (
            <span className="text-indigo-600 ml-1">+{additionalProgramsCount} more</span>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'header-badge') {
    return (
      <div className={`bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-xl p-3 px-4 shadow-sm border border-slate-700 flex items-center space-x-3.5 ${className}`}>
        <div className="p-2 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 shrink-0">
          <Award className="w-5 h-5 text-teal-400" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-teal-400">
              Participation Stat
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase bg-teal-500/20 text-teal-300 border border-teal-500/30">
              {tierText}
            </span>
          </div>
          <div className="text-xs font-bold text-white flex items-center gap-2 mt-0.5">
            <span className="flex items-center space-x-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isApproved ? 'bg-emerald-400' : isDenied ? 'bg-rose-400' : 'bg-amber-400'}`} />
              <span>{statusText}</span>
            </span>
            <span className="text-[11px] text-teal-300 font-black">• {calculatedRate}%</span>
          </div>
          <div className="text-[10px] text-slate-300 font-medium truncate max-w-[200px] mt-0.5">
            {primaryProgram} {additionalProgramsCount > 0 ? `(+${additionalProgramsCount} programs)` : ''}
          </div>
        </div>
      </div>
    );
  }

  // Full variant
  return (
    <div className={`p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 shadow-xs ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <Award className="w-4 h-4 text-teal-600" />
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Household Participation Stat
          </h4>
        </div>
        <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
          {calculatedRate}% Rate
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Program Standing:</span>
          <span className="font-bold text-slate-900">{statusText}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Compliance Tier:</span>
          <span className="font-semibold text-slate-700">{tierText}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-500">Participating Programs:</span>
          <span className="font-bold text-indigo-700">{programs.join(', ')}</span>
        </div>
      </div>
    </div>
  );
};
