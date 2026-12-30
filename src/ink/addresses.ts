import type { Address } from 'viem';

export const INK_SEPOLIA_CHAIN_ID = 763373 as const;

function resolveAddress(rawValue: string | undefined, fallback: Address): Address {
  const raw = rawValue?.trim();
  if (raw && /^0x[0-9a-fA-F]{40}$/.test(raw)) {
    return raw as Address;
  }
  return fallback;
}

const DEFAULT_MOCK_USDC = '0x76287AE0e50705B9A7F417F8651B1a8ed96b6571' as Address;
const DEFAULT_TYDRO_ATOKEN = '0x9eafaDF570b8Fcc07cD3F83AA8acC176B8583475' as Address;
const DEFAULT_TYDRO_FORK_POOL = '0x7e052bc2fe92211FB89A2570ECCFD48E56de81b2' as Address;
const DEFAULT_BOOSTER_VAULT = '0xa33ae04ab8223b651e0B5593f25bA2Cd7c41eC7C' as Address;
const DEFAULT_ORIGINAL_GEAR = '0x397A685E7B3d75B85B5080d1a9BD4a40ABBb56b7' as Address;

export const MOCK_USDC: Address = resolveAddress(
  import.meta.env.VITE_INK_MOCK_USDC,
  DEFAULT_MOCK_USDC,
);
export const TYDRO_ATOKEN: Address = resolveAddress(
  import.meta.env.VITE_INK_TYDRO_ATOKEN,
  DEFAULT_TYDRO_ATOKEN,
);
export const TYDRO_FORK_POOL: Address = resolveAddress(
  import.meta.env.VITE_INK_TYDRO_FORK_POOL,
  DEFAULT_TYDRO_FORK_POOL,
);
export const BOOSTER_VAULT: Address = resolveAddress(
  import.meta.env.VITE_INK_BOOSTER_VAULT,
  DEFAULT_BOOSTER_VAULT,
);
export const ORIGINAL_GEAR: Address = resolveAddress(
  import.meta.env.VITE_INK_ORIGINAL_GEAR,
  DEFAULT_ORIGINAL_GEAR,
);

// Backward-compatible aliases
export const MOCK_ATOKEN: Address = TYDRO_ATOKEN;
export const MOCK_TYDRO_POOL: Address = TYDRO_FORK_POOL;

export const INK_SEPOLIA_ADDRESSES = {
  MOCK_USDC,
  TYDRO_ATOKEN,
  TYDRO_FORK_POOL,
  BOOSTER_VAULT,
  ORIGINAL_GEAR,
  MOCK_ATOKEN,
  MOCK_TYDRO_POOL,
} as const;

export const INK_SEPOLIA_EXPLORER = 'https://explorer-sepolia.inkonchain.com';
