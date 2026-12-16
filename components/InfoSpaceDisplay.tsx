import React from 'react';

interface InfoSpaceDisplayProps {
  content: string;
}

const InfoSpaceDisplay: React.FC<InfoSpaceDisplayProps> = ({ content }) => {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg border-l-8 border-blue-500">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-blue-600 font-bold text-xl block">From the Supervisor's Desk</h2>
      </div>
      <div 
        className="info-space-content"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </div>
  );
};

export default InfoSpaceDisplay;