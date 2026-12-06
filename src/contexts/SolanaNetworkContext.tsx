import React, { createContext, useContext, useMemo, useState } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';

export type SolanaNetwork = 'devnet' | 'mainnet-beta';

interface SolanaNetworkContextValue {
  network: SolanaNetwork;
  setNetwork: (net: SolanaNetwork) => void;
  endpoint: string;
}

const STORAGE_KEY = 'gecko_dash_solana_network';

const SolanaNetworkContext = createContext<SolanaNetworkContextValue>({
  network: 'devnet',
  setNetwork: () => {},
  endpoint: 'https://api.devnet.solana.com',
});

export const useSolanaNetwork = () => useContext(SolanaNetworkContext);

export const SolanaNetworkProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [network, setNetworkState] = useState<SolanaNetwork>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'mainnet-beta' || saved === 'devnet') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'devnet';
  });

  const setNetwork = (net: SolanaNetwork) => {
    setNetworkState(net);
    try {
      localStorage.setItem(STORAGE_KEY, net);
    } catch {
      // ignore
    }
  };

  const endpoint = useMemo(() => {
    if (network === 'devnet') {
      return 'https://api.devnet.solana.com';
    }
    if (import.meta.env.VITE_SOLANA_RPC_URL) {
      return import.meta.env.VITE_SOLANA_RPC_URL;
    }
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/api/solana-rpc`;
    }
    return 'https://solana-rpc.publicnode.com';
  }, [network]);

  return (
    <SolanaNetworkContext.Provider value={{ network, setNetwork, endpoint }}>
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={[]} autoConnect>
          <WalletModalProvider>{children}</WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
    </SolanaNetworkContext.Provider>
  );
};
