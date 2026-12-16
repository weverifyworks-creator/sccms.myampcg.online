import React, { useState, useEffect } from 'react';
import { DirectiveClientInfo } from '../types';

interface AiDirectiveSessionModalProps {
  clientInfo: DirectiveClientInfo;
  onClose: () => void;
  onComplete: (clientInfo: DirectiveClientInfo) => void;
}

const AiDirectiveSessionModal: React.FC<AiDirectiveSessionModalProps> = ({ clientInfo, onClose, onComplete }) => {
  const [sessionStatus, setSessionStatus] = useState<'idle' | 'active' | 'generating' | 'complete'>('idle');
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  
  useEffect(() => {
    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
      setMicPermission(permissionStatus.state);
      permissionStatus.onchange = () => {
        setMicPermission(permissionStatus.state);
      };
    });
  }, []);

  const requestMicPermission = () => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(() => {
        setMicPermission('granted');
        setSessionStatus('active');
      })
      .catch(() => {
        setMicPermission('denied');
      });
  };

  const handleStartSession = () => {
    if (micPermission === 'granted') {
      setSessionStatus('active');
    } else {
      requestMicPermission();
    }
  };
  
  const handleComplete = () => {
    setSessionStatus('generating');
    setTimeout(() => {
        onComplete(clientInfo);
    }, 1500); // Simulate document generation
  };

  const renderContent = () => {
    switch(sessionStatus) {
      case 'idle':
        return (
          <>
            <p className="text-center text-gray-600 mb-6">This will begin a simulated AI-powered voice session to guide the client through their Advance Directive questionnaire.</p>
            {micPermission === 'denied' && (
              <p className="text-center text-red-600 font-semibold mb-4">Microphone access is denied. Please enable it in your browser settings to proceed.</p>
            )}
            <button onClick={handleStartSession} disabled={micPermission === 'denied'} className="w-full py-3 px-6 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 disabled:bg-purple-300">
              {micPermission === 'granted' ? 'Start Session' : 'Request Microphone & Start'}
            </button>
          </>
        );
      case 'active':
        return (
          <div className="text-center">
            <div className="text-5xl mb-4 animate-pulse">🤖</div>
            <p className="text-xl font-semibold text-gray-800">AI Session in Progress...</p>
            <p className="text-gray-600 mt-2">Guiding {clientInfo.name} through the questionnaire.</p>
            <div className="mt-8 p-4 bg-gray-100 rounded-lg">
                <p className="font-mono text-lg text-blue-700">"Okay, {clientInfo.name.split(' ')[0]}, let's talk about your choices for end-of-life care..."</p>
            </div>
            <button onClick={handleComplete} className="mt-8 w-full py-3 px-6 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700">
                End Session & Generate Document
            </button>
          </div>
        );
      case 'generating':
         return (
          <div className="text-center">
            <svg className="animate-spin h-10 w-10 text-purple-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-xl font-semibold text-gray-800 mt-4">Generating Directive Document...</p>
            <p className="text-gray-600 mt-2">Please wait a moment.</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg border-t-8 border-purple-600 relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold disabled:opacity-50" disabled={sessionStatus === 'generating'}>&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">AI-Powered Directive Session</h2>
      <div className="py-6">
        {renderContent()}
      </div>
    </div>
  );
};

export default AiDirectiveSessionModal;