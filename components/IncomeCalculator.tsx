import React, { useState, useMemo } from 'react';

interface IncomeCalculatorProps {
  onClose: () => void;
}

const IncomeCalculator: React.FC<IncomeCalculatorProps> = ({ onClose }) => {
  const [calculationType, setCalculationType] = useState<'weekly' | 'hourly'>('weekly');
  const [weeklyIncome, setWeeklyIncome] = useState('');
  const [hourlyWage, setHourlyWage] = useState('');
  const [hoursPerWeek, setHoursPerWeek] = useState('');

  const annualIncome = useMemo(() => {
    if (calculationType === 'weekly') {
      const weekly = parseFloat(weeklyIncome);
      if (!isNaN(weekly)) {
        return weekly * 52;
      }
    } else if (calculationType === 'hourly') {
      const wage = parseFloat(hourlyWage);
      const hours = parseFloat(hoursPerWeek);
      if (!isNaN(wage) && !isNaN(hours)) {
        return wage * hours * 52;
      }
    }
    return null;
  }, [calculationType, weeklyIncome, hourlyWage, hoursPerWeek]);

  const clearForm = () => {
    setWeeklyIncome('');
    setHourlyWage('');
    setHoursPerWeek('');
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border-t-8 border-green-600">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-gray-800">Income Calculator</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </div>
      
      <p className="text-sm text-gray-600 mb-4">Calculate estimated annual income based on weekly or hourly rates.</p>

      <div className="flex border border-gray-300 rounded-lg p-1 mb-4">
        <button
          onClick={() => setCalculationType('weekly')}
          className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${calculationType === 'weekly' ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          By Week
        </button>
        <button
          onClick={() => setCalculationType('hourly')}
          className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${calculationType === 'hourly' ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          By Hour
        </button>
      </div>

      <div className="space-y-4">
        {calculationType === 'weekly' ? (
          <div>
            <label htmlFor="weeklyIncome" className="block text-sm font-medium text-gray-700">Gross Weekly Income</label>
            <div className="mt-1 relative rounded-md shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">$</span>
              </div>
              <input
                type="number"
                name="weeklyIncome"
                id="weeklyIncome"
                className="focus:ring-green-500 focus:border-green-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md"
                placeholder="0.00"
                value={weeklyIncome}
                onChange={(e) => setWeeklyIncome(e.target.value)}
                autoFocus
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="hourlyWage" className="block text-sm font-medium text-gray-700">Hourly Wage</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">$</span>
                </div>
                <input
                  type="number"
                  name="hourlyWage"
                  id="hourlyWage"
                  className="focus:ring-green-500 focus:border-green-500 block w-full pl-7 sm:text-sm border-gray-300 rounded-md"
                  placeholder="0.00"
                  value={hourlyWage}
                  onChange={(e) => setHourlyWage(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div>
              <label htmlFor="hoursPerWeek" className="block text-sm font-medium text-gray-700">Hours Per Week</label>
              <input
                type="number"
                name="hoursPerWeek"
                id="hoursPerWeek"
                className="mt-1 focus:ring-green-500 focus:border-green-500 block w-full sm:text-sm border-gray-300 rounded-md"
                placeholder="e.g., 40"
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-gray-100 rounded-lg text-center">
        <h3 className="text-sm font-medium text-gray-600">Estimated Annual Income</h3>
        <p className="text-3xl font-bold text-green-700 mt-1">
          {annualIncome !== null ? annualIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '$0.00'}
        </p>
      </div>
      
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={clearForm}
          className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300"
        >
          Clear
        </button>
      </div>

    </div>
  );
};

export default IncomeCalculator;
