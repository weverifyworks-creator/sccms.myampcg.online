import React, { useState } from 'react';

interface GrossProcessingVolumeProps {
  onClose: () => void;
}

const GrossProcessingVolume: React.FC<GrossProcessingVolumeProps> = ({ onClose }) => {
  const [copySuccess, setCopySuccess] = useState('');

  const sqlCode = `-- This template returns gross processing volume for each currency per month, assuming a local timezone of PT
-- Note: charges can change over time, for example if a charge gets refunded.
-- Always use the balance transactions table if you need to create reports for accounting purposes

-- charges_timezone_conversion is a temporary table that converts timestamp with UTC timezone to 'America/Los_Angeles' timezone
-- Note: The Sigma display will always show all times in UTC, however the exported CSV will display the correct time zone.
with charges_timezone_conversion as (
  select
    date_trunc('month', created at time zone 'America/Los_Angeles') as month,
    currency,
    amount
  from charges
  where captured -- filter out uncaptured charges
)

-- Compute the monthly gross charges for each month and currency
select
  date_format(month, '%Y-%m') as month,
  currency,
  sum(decimalize_amount_no_display(currency, amount)) as gross_charges
from charges_timezone_conversion
where month >= date_add('month', -24, date_trunc('month', current_timestamp at time zone 'America/Los_Angeles'))
group by 1, 2
order by 1 desc, 2`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlCode).then(() => {
      setCopySuccess('Copied!');
      setTimeout(() => setCopySuccess(''), 2000);
    }, () => {
      setCopySuccess('Failed to copy');
      setTimeout(() => setCopySuccess(''), 2000);
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 w-full max-w-3xl border-t-8 border-gray-800 overflow-y-auto max-h-[90vh] relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-black">Gross Processing Volume Query</h1>
        <p className="text-gray-600 mt-2">This SQL query can be used to calculate gross processing volume for each currency per month.</p>
      </header>
      <div className="relative bg-gray-900 text-white p-4 rounded-lg">
        <button onClick={handleCopy} className="absolute top-2 right-2 bg-gray-700 hover:bg-gray-600 text-white text-xs font-semibold py-1 px-3 rounded">
          {copySuccess || 'Copy'}
        </button>
        <pre className="whitespace-pre-wrap text-sm overflow-x-auto">
          <code>{sqlCode}</code>
        </pre>
      </div>
    </div>
  );
};

export default GrossProcessingVolume;
