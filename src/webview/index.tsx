import React from 'react';
import ReactDOM from 'react-dom/client';
// DÜZELTME: Render edilecek doğru React bileşeni olan 'ManagementPanel' import edildi.
import { ManagementPanel } from './ManagementPanel';

const rootElement = document.getElementById('root');

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  
  root.render(
    <React.StrictMode>
      {/* DÜZELTME: Doğru bileşen adı kullanıldı. */}
      <ManagementPanel />
    </React.StrictMode>
  );
} else {
  console.error("React için 'root' elementi bulunamadı.");
}