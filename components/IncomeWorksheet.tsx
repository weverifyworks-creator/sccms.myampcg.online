
import React, { useState, useMemo } from 'react';
import { TicHouseholdMember, IncomeWorksheetData, IncomeWorksheetSource } from '../types';

interface IncomeWorksheetProps {
  member: TicHouseholdMember;
  existingWorksheet?: IncomeWorksheetData;
  onSave: (worksheet: IncomeWorksheetData) => void;
  onClose: () => void;
}

const FREQUENCY_MULTIPLIERS: Record<Exclude<IncomeWorksheetSource['frequency'], 'Hourly'>, number> = {
  'Weekly': 52,
  'Bi-Weekly': 26,
  'Semi-Monthly': 24,
  'Monthly': 12,
  'Annually': 1,
};

const FREQUENCIES: IncomeWorksheetSource['frequency'][] = ['Hourly', 'Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly', 'Annually'];

const IncomeWorksheet: React.FC<IncomeWorksheetProps> = ({ member, existingWorksheet, onSave, onClose }) => {
  const [incomeSources, setIncomeSources] = useState<IncomeWorksheetSource[]>(
    existingWorksheet?.incomeSources.length ? existingWorksheet.incomeSources : [{ id: `src-${Date.now()}`, source: '', amount: 0, frequency: 'Weekly' }]
  );

  const totalAnnualIncome = useMemo(() => {
    return incomeSources.reduce((total, src) => {
      if (src.frequency === 'Hourly') {
        return total + (src.amount * (src.hoursPerWeek || 0) * 52);
      }
      const multiplier = FREQUENCY_MULTIPLIERS[src.frequency] || 0;
      return total + (src.amount * multiplier);
    }, 0);
  }, [incomeSources]);

  const updateSource = (id: string, field: keyof Omit<IncomeWorksheetSource, 'id'>, value: string | number) => {
    setIncomeSources(sources => sources.map(src => {
      if (src.id !== id) return src;
  
      const updatedValue = (field === 'amount' || field === 'hoursPerWeek') ? parseFloat(String(value)) || 0 : value;
      const newSrc = { ...src, [field]: updatedValue };
  
      // Handle frequency change logic
      if (field === 'frequency') {
        if (value === 'Hourly' && src.frequency !== 'Hourly') {
          newSrc.hoursPerWeek = src.hoursPerWeek || 40; // Default to 40 hours
        } else if (value !== 'Hourly' && src.frequency === 'Hourly') {
          delete newSrc.hoursPerWeek;
        }
      }
      
      return newSrc;
    }));
  };

  const addSource = () => {
    setIncomeSources(sources => [...sources, { id: `src-${Date.now()}`, source: '', amount: 0, frequency: 'Weekly' }]);
  };

  const removeSource = (id: string) => {
    if (incomeSources.length > 1) {
      setIncomeSources(sources => sources.filter(src => src.id !== id));
    }
  };

  const handleSave = () => {
    onSave({
      memberId: member.id,
      memberName: `${member.firstName} ${member.lastName}`,
      incomeSources: incomeSources.filter(s => s.source.trim() && s.amount > 0),
      totalAnnualIncome,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1003]">
      <div className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Income Calculation Worksheet</h2>
            <p className="text-gray-600">For: <strong>{member.firstName} {member.lastName}</strong></p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </header>
        
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {incomeSources.map((source) => (
            <div key={source.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-2 border rounded-md bg-gray-50">
              <div className="sm:col-span-4">
                <label className="text-xs text-gray-700">Source of Income</label>
                <input type="text" value={source.source} onChange={e => updateSource(source.id, 'source', e.target.value)} placeholder="e.g., Employer Name" className="w-full p-2 border rounded-md text-sm" />
              </div>

              {source.frequency === 'Hourly' ? (
                <>
                  <div className="sm:col-span-2">
                    <label className="text-xs text-gray-700">Hourly Wage</label>
                    <input type="number" step="0.01" value={source.amount} onChange={e => updateSource(source.id, 'amount', e.target.value)} placeholder="0.00" className="w-full p-2 border rounded-md text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs text-gray-700">Frequency</label>
                    <select value={source.frequency} onChange={e => updateSource(source.id, 'frequency', e.target.value)} className="w-full p-2 border rounded-md bg-white text-sm">
                      {FREQUENCIES.map(freq => <option key={freq} value={freq}>{freq}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-xs text-gray-700">Hours Per Week</label>
                    <input type="number" value={source.hoursPerWeek || ''} onChange={e => updateSource(source.id, 'hoursPerWeek', e.target.value)} placeholder="e.g. 40" className="w-full p-2 border rounded-md text-sm" />
                  </div>
                </>
              ) : (
                <>
                  <div className="sm:col-span-3">
                    <label className="text-xs text-gray-700">Amount</label>
                    <input type="number" step="0.01" value={source.amount} onChange={e => updateSource(source.id, 'amount', e.target.value)} placeholder="0.00" className="w-full p-2 border rounded-md text-sm" />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-xs text-gray-700">Frequency</label>
                    <select value={source.frequency} onChange={e => updateSource(source.id, 'frequency', e.target.value)} className="w-full p-2 border rounded-md bg-white text-sm">
                      {FREQUENCIES.map(freq => <option key={freq} value={freq}>{freq}</option>)}
                    </select>
                  </div>
                </>
              )}
              
              <div className="sm:col-span-1 flex items-center h-full justify-end">
                <button onClick={() => removeSource(source.id)} disabled={incomeSources.length <= 1} className="text-red-500 hover:text-red-700 disabled:opacity-20 text-xl p-1">
                  &times;
                </button>
              </div>
            </div>
          ))}
          <button onClick={addSource} className="text-sm py-1 px-3 bg-gray-200 rounded-md hover:bg-gray-300">+ Add Income Source</button>
        </div>
        
        <div className="mt-4 p-4 bg-gray-100 rounded-lg text-center">
            <h3 className="text-sm font-medium text-gray-600">Total Calculated Annual Income</h3>
            <p className="text-3xl font-bold text-green-700 mt-1">
            {totalAnnualIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
            </p>
        </div>

        <footer className="flex justify-end gap-4 mt-6 pt-4 border-t">
          <button type="button" onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
          <button type="button" onClick={handleSave} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Save Worksheet & Update Total</button>
        </footer>
      </div>
    </div>
  );
};

export default IncomeWorksheet;
