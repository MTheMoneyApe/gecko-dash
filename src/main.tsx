import './polyfills';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@solana/wallet-adapter-react-ui/styles.css';
import './index.css';
import App from './App.tsx';
import { SolanaNetworkProvider } from './contexts/SolanaNetworkContext';
import { InkWalletProvider } from './ink/InkWalletProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaNetworkProvider>
      <InkWalletProvider>
        <App />
      </InkWalletProvider>
    </SolanaNetworkProvider>
  </StrictMode>
);
