import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { DataProvider } from './context/DataContext';
import PublicTic0059Application, { isPublic0059ApplicationRoute } from './components/PublicTic0059Application';
import ClientPortalApp, { detectExternalPortalMode } from './components/ClientPortalApp';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const externalPortalMode = detectExternalPortalMode();

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {isPublic0059ApplicationRoute() ? (
      <PublicTic0059Application />
    ) : externalPortalMode ? (
      <ClientPortalApp initialMode={externalPortalMode} />
    ) : (
      <DataProvider>
        <App />
      </DataProvider>
    )}
  </React.StrictMode>
);