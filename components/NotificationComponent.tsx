import React from 'react';

interface NotificationComponentProps {
  type: 'info' | 'warning' | 'success';
  message: string;
  title?: string;
  link?: {
    text: string;
    onClick: () => void;
  };
  onClose?: () => void;
}

const typeStyles = {
  info: {
    icon: 'ℹ️',
    containerClasses: 'bg-blue-100 border-l-8 border-blue-500 text-blue-800',
    titleClasses: 'text-blue-900',
    buttonClasses: 'bg-blue-600 text-white hover:bg-blue-700',
  },
  warning: {
    icon: '⚠️',
    containerClasses: 'bg-red-100 border-l-8 border-red-600 text-red-800 animate-pulse',
    titleClasses: 'text-red-900 font-extrabold',
    buttonClasses: 'bg-red-600 text-white hover:bg-red-700',
  },
  success: {
    icon: '✅',
    containerClasses: 'bg-green-100 border-l-8 border-green-600 text-green-800',
    titleClasses: 'text-green-900',
    buttonClasses: 'bg-green-600 text-white hover:bg-green-700',
  },
};

const NotificationComponent: React.FC<NotificationComponentProps> = ({ type, title, message, link, onClose }) => {
  const styles = typeStyles[type];

  return (
    <div className={`p-6 rounded-lg shadow-lg ${styles.containerClasses}`}>
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 text-3xl">{styles.icon}</div>
            <div>
                {title && <h2 className={`text-2xl ${styles.titleClasses}`}>{title}</h2>}
                <p className={`mt-1 ${title ? 'text-lg' : 'text-base font-medium'}`}>{message}</p>
            </div>
        </div>
        <div className="flex items-center gap-4">
            {link && (
            <button
                onClick={link.onClick}
                className={`py-3 px-6 font-bold rounded-lg transition-colors flex-shrink-0 ${styles.buttonClasses}`}
            >
                {link.text}
            </button>
            )}
            {onClose && (
            <button
                onClick={onClose}
                className="text-2xl font-bold opacity-70 hover:opacity-100"
                aria-label="Close notification"
            >
                &times;
            </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default NotificationComponent;
