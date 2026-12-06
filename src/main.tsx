import { Buffer } from 'buffer';
(window as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@solana/wallet-adapter-react-ui/styles.css';
import './index.css';
import App from './App.tsx';
import { SolanaNetworkProvider } from './contexts/SolanaNetworkContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaNetworkProvider>
      <App />
    </SolanaNetworkProvider>
  </StrictMode>
);
