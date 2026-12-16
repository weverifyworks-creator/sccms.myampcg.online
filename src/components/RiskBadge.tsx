import React from 'react';
import { Subsidy } from '../types';

export function RiskBadge({ level }: { level: Subsidy['riskLevel'] }) {
  const colors = {
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    High: 'bg-red-50 text-red-700 border-red-200',
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${colors[level]}`}>
      {level}
    </span>
  );
}
