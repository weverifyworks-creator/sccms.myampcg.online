import React from 'react';
import ReactDOM from 'react-dom/client';
import jsPDF from 'jspdf';
import App from '../App';
import './index.css';
import { DataProvider } from '../context/DataContext';

if (typeof window !== 'undefined') {
  (window as any).jspdf = { jsPDF };
  (window as any).jsPDF = jsPDF;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DataProvider>
      <App />
    </DataProvider>
  </React.StrictMode>,
);

