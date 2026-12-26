import { defineChain } from 'viem';
import { createConfig, http } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { INK_SEPOLIA_CHAIN_ID, INK_SEPOLIA_EXPLORER } from './addresses';

export const INK_SEPOLIA_RPC_URL = 'https://rpc-gel-sepolia.inkonchain.com';

export const inkSepolia = defineChain({
  id: INK_SEPOLIA_CHAIN_ID,
  name: 'Ink Sepolia',
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [INK_SEPOLIA_RPC_URL],
    },
  },
  blockExplorers: {
    default: {
      name: 'Ink Sepolia Explorer',
      url: INK_SEPOLIA_EXPLORER,
    },
  },
  testnet: true,
});

export const inkWagmiConfig = createConfig({
  chains: [inkSepolia],
  connectors: [injected()],
  transports: {
    [inkSepolia.id]: http(INK_SEPOLIA_RPC_URL),
  },
});
