import React from 'react';
import { Stamp as StampType } from '../types';

interface StampProps {
    type: StampType['type'];
    date: string;
    isPreview?: boolean;
}

const stampStyles: Record<StampType['type'], { border: string; text: string }> = {
    Received: { border: 'border-blue-500', text: 'text-blue-500' },
    Accepted: { border: 'border-green-500', text: 'text-green-500' },
    Denied: { border: 'border-red-500', text: 'text-red-500' },
    File: { border: 'border-gray-500', text: 'text-gray-500' },
    Paid: { border: 'border-green-700', text: 'text-green-700' },
    'Payment Due': { border: 'border-yellow-600', text: 'text-yellow-600' },
};


const Stamp: React.FC<StampProps> = ({ type, date, isPreview = false }) => {
    const styles = stampStyles[type] || stampStyles.File;
    return (
        <div className={`stamp ${isPreview ? 'stamp-preview' : ''} ${styles.border} ${styles.text}`}>
            <span>{type}</span>
            <div className="stamp-date">{date}</div>
        </div>
    );
};

export default Stamp;