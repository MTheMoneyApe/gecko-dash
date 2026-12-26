import { useCallback, useMemo, useState } from 'react';
import { BaseError, parseUnits, zeroAddress, type Address, type Hash } from 'viem';
import {
  useAccount,
  useChainId,
  useConnect,
  useDisconnect,
  usePublicClient,
  useReadContracts,
  useSwitchChain,
  useWriteContract,
} from 'wagmi';
import {
  BOOSTER_VAULT,
  MOCK_ATOKEN,
  MOCK_TYDRO_POOL,
  MOCK_USDC,
} from './addresses';
import {
  boosterVaultAbi,
  erc20Abi,
  mockTydroPoolAbi,
  mockUsdcAbi,
} from './abis';
import {
  getBoostTierBuff,
  type BoostTier,
  type BoostTierBuff,
} from './boostTiers';
import { inkSepolia } from './config';

export const USDC_DECIMALS = 6;
export const FAUCET_MINT_AMOUNT = 100_000_000n; // 100 MockUSDC (6 decimals)

export type BoosterVaultAction =
  | 'connect'
  | 'switchChain'
  | 'mintTestUsdc'
  | 'approve'
  | 'deposit'
  | 'requestWithdraw'
  | 'claimWithdraw'
  | 'instantWithdraw'
  | 'simulateYield'
  | 'harvestYield';

export interface UseBoosterVaultReturn {
  // Wallet & chain state
  address: Address | undefined;
  isConnected: boolean;
  isConnecting: boolean;
  chainId: number;
  isWrongChain: boolean;

  // User reads (0n / 0 when disconnected)
  usdcBalance: bigint;
  allowance: bigint;
  activePrincipal: bigint;
  pendingWithdraw: bigint;
  unlockTime: bigint;
  boostTier: BoostTier;
  boostBuff: BoostTierBuff;

  // Vault global reads (always read on Ink Sepolia)
  totalLiability: bigint;
  vaultATokenBalance: bigint;
  pendingYield: bigint;
  maxDepositPerUser: bigint;
  cooldownDuration: bigint;
  expressFeeBps: bigint;
  tier1Min: bigint;
  tier2Min: bigint;
  tier3Min: bigint;

  // UI & tx state
  isLoading: boolean;
  busyAction: BoosterVaultAction | null;
  error: string | null;
  lastTxHash: Hash | null;
  clearError: () => void;
  refetchAll: () => Promise<void>;

  // Actions
  connectEvm: () => Promise<void>;
  disconnectEvm: () => void;
  switchToInkSepolia: () => Promise<void>;
  mintTestUsdc: () => Promise<Hash>;
  deposit: (amountUsdc: string) => Promise<Hash>;
  requestWithdraw: (amountUsdc: string) => Promise<Hash>;
  claimWithdraw: () => Promise<Hash>;
  instantWithdraw: (amountUsdc: string) => Promise<Hash>;
  simulateYield: (amountUsdc: string) => Promise<Hash>;
  harvestYield: () => Promise<Hash>;
}

function toBoostTier(raw: number | bigint | undefined): BoostTier {
  const n = typeof raw === 'bigint' ? Number(raw) : (raw ?? 0);
  if (n >= 3) return 3;
  if (n === 2) return 2;
  if (n === 1) return 1;
  return 0;
}

function parseUsdcAmount(amountUsdc: string): bigint {
  const trimmed = amountUsdc.trim();
  if (!trimmed) {
    throw new Error('Enter a USDC amount.');
  }
  let parsed: bigint;
  try {
    parsed = parseUnits(trimmed, USDC_DECIMALS);
  } catch {
    throw new Error('Invalid USDC amount format.');
  }
  if (parsed <= 0n) {
    throw new Error('Amount must be greater than 0.');
  }
  return parsed;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof BaseError) {
    return err.shortMessage || err.message;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Transaction failed.';
}

async function addInkSepoliaToInjectedWallet(): Promise<void> {
  const eth = (globalThis as { ethereum?: { request?: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
  if (!eth?.request) return;
  await eth.request({
    method: 'wallet_addEthereumChain',
    params: [
      {
        chainId: `0x${inkSepolia.id.toString(16)}`,
        chainName: inkSepolia.name,
        nativeCurrency: inkSepolia.nativeCurrency,
        rpcUrls: [...inkSepolia.rpcUrls.default.http],
        blockExplorerUrls: [inkSepolia.blockExplorers.default.url],
      },
    ],
  });
}

export function useBoosterVault(): UseBoosterVaultReturn {
  const { address, isConnected, isConnecting } = useAccount();
  const chainId = useChainId();
  const { connectors, mutateAsync: connectAsync } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  const { mutateAsync: switchChainAsync } = useSwitchChain();
  const { mutateAsync: writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient({ chainId: inkSepolia.id });

  const [busyAction, setBusyAction] = useState<BoosterVaultAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<Hash | null>(null);

  const isWrongChain = isConnected && chainId !== inkSepolia.id;

  // Vault globals — always read on Ink Sepolia regardless of wallet connection
  const globalContracts = useMemo(
    () =>
      [
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'totalLiability',
          chainId: inkSepolia.id,
        },
        {
          address: MOCK_ATOKEN,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [BOOSTER_VAULT],
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'maxDepositPerUser',
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'cooldownDuration',
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'expressFeeBps',
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'tier1Min',
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'tier2Min',
          chainId: inkSepolia.id,
        },
        {
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'tier3Min',
          chainId: inkSepolia.id,
        },
      ] as const,
    [],
  );

  const {
    data: globalData,
    isLoading: isGlobalLoading,
    refetch: refetchGlobals,
  } = useReadContracts({
    contracts: globalContracts,
    allowFailure: true,
    query: {
      refetchInterval: 15_000,
    },
  });

  // User reads — enabled only when an EVM wallet is connected
  const userContracts = useMemo(() => {
    const userAddress = address ?? zeroAddress;
    return [
      {
        address: MOCK_USDC,
        abi: mockUsdcAbi,
        functionName: 'balanceOf',
        args: [userAddress],
        chainId: inkSepolia.id,
      },
      {
        address: MOCK_USDC,
        abi: mockUsdcAbi,
        functionName: 'allowance',
        args: [userAddress, BOOSTER_VAULT],
        chainId: inkSepolia.id,
      },
      {
        address: BOOSTER_VAULT,
        abi: boosterVaultAbi,
        functionName: 'balances',
        args: [userAddress],
        chainId: inkSepolia.id,
      },
      {
        address: BOOSTER_VAULT,
        abi: boosterVaultAbi,
        functionName: 'withdrawRequests',
        args: [userAddress],
        chainId: inkSepolia.id,
      },
      {
        address: BOOSTER_VAULT,
        abi: boosterVaultAbi,
        functionName: 'getBoostTier',
        args: [userAddress],
        chainId: inkSepolia.id,
      },
    ] as const;
  }, [address]);

  const {
    data: userData,
    isLoading: isUserLoading,
    refetch: refetchUser,
  } = useReadContracts({
    contracts: userContracts,
    allowFailure: true,
    query: {
      enabled: Boolean(address),
      refetchInterval: 10_000,
    },
  });

  const totalLiability = (globalData?.[0]?.result as bigint | undefined) ?? 0n;
  const vaultATokenBalance = (globalData?.[1]?.result as bigint | undefined) ?? 0n;
  const pendingYield =
    vaultATokenBalance > totalLiability ? vaultATokenBalance - totalLiability : 0n;
  const maxDepositPerUser = (globalData?.[2]?.result as bigint | undefined) ?? 0n;
  const cooldownDuration = (globalData?.[3]?.result as bigint | undefined) ?? 0n;
  const expressFeeBps = (globalData?.[4]?.result as bigint | undefined) ?? 0n;
  const tier1Min = (globalData?.[5]?.result as bigint | undefined) ?? 100_000_000n;
  const tier2Min = (globalData?.[6]?.result as bigint | undefined) ?? 500_000_000n;
  const tier3Min = (globalData?.[7]?.result as bigint | undefined) ?? 2_000_000_000n;

  const usdcBalance = address
    ? ((userData?.[0]?.result as bigint | undefined) ?? 0n)
    : 0n;
  const allowance = address
    ? ((userData?.[1]?.result as bigint | undefined) ?? 0n)
    : 0n;
  const activePrincipal = address
    ? ((userData?.[2]?.result as bigint | undefined) ?? 0n)
    : 0n;
  const withdrawReq = address
    ? (userData?.[3]?.result as readonly [bigint, bigint] | undefined)
    : undefined;
  const pendingWithdraw = withdrawReq?.[0] ?? 0n;
  const unlockTime = withdrawReq?.[1] ?? 0n;
  const boostTier: BoostTier = address
    ? toBoostTier(userData?.[4]?.result as number | bigint | undefined)
    : 0;
  const boostBuff = useMemo(() => getBoostTierBuff(boostTier), [boostTier]);

  const clearError = useCallback(() => setError(null), []);

  const refetchAll = useCallback(async () => {
    const tasks: Promise<unknown>[] = [refetchGlobals()];
    if (address) {
      tasks.push(refetchUser());
    }
    await Promise.all(tasks);
  }, [address, refetchGlobals, refetchUser]);

  const performSwitchToInkSepolia = useCallback(async () => {
    try {
      await switchChainAsync({ chainId: inkSepolia.id });
    } catch (err) {
      const code = (err as { code?: number; cause?: { code?: number } })?.code ??
        (err as { cause?: { code?: number } })?.cause?.code;
      if (code === 4902) {
        await addInkSepoliaToInjectedWallet();
        await switchChainAsync({ chainId: inkSepolia.id });
        return;
      }
      throw err;
    }
  }, [switchChainAsync]);

  const switchToInkSepolia = useCallback(async () => {
    setError(null);
    setBusyAction('switchChain');
    try {
      await performSwitchToInkSepolia();
    } catch (err) {
      setError(extractErrorMessage(err));
      throw err;
    } finally {
      setBusyAction(null);
    }
  }, [performSwitchToInkSepolia]);

  const connectEvm = useCallback(async () => {
    setError(null);
    setBusyAction('connect');
    try {
      const connector = connectors[0];
      if (!connector) {
        throw new Error('No injected EVM wallet found (install MetaMask or Rabby).');
      }
      const result = await connectAsync({ connector, chainId: inkSepolia.id });
      if (result.chainId !== inkSepolia.id) {
        try {
          await performSwitchToInkSepolia();
        } catch (switchErr) {
          // Keep wallet connected; surface clear chain-switch message
          setError(extractErrorMessage(switchErr));
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err));
      throw err;
    } finally {
      setBusyAction(null);
    }
  }, [connectors, connectAsync, performSwitchToInkSepolia]);

  const disconnectEvm = useCallback(() => {
    setError(null);
    setLastTxHash(null);
    disconnect();
  }, [disconnect]);

  const ensureReadyForWrite = useCallback(async (): Promise<Address> => {
    if (!isConnected || !address) {
      throw new Error('Connect an EVM wallet first.');
    }
    if (chainId !== inkSepolia.id) {
      try {
        await performSwitchToInkSepolia();
      } catch {
        throw new Error(
          `Wrong network. Please switch your wallet to Ink Sepolia (Chain ID ${inkSepolia.id}).`,
        );
      }
    }
    return address;
  }, [isConnected, address, chainId, performSwitchToInkSepolia]);

  const waitAndRefresh = useCallback(
    async (hash: Hash) => {
      setLastTxHash(hash);
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }
      await refetchAll();
    },
    [publicClient, refetchAll],
  );

  const mintTestUsdc = useCallback(async (): Promise<Hash> => {
    setError(null);
    setBusyAction('mintTestUsdc');
    try {
      const user = await ensureReadyForWrite();
      const hash = await writeContractAsync({
        address: MOCK_USDC,
        abi: mockUsdcAbi,
        functionName: 'mint',
        args: [user, FAUCET_MINT_AMOUNT],
        chainId: inkSepolia.id,
      });
      await waitAndRefresh(hash);
      return hash;
    } catch (err) {
      setError(extractErrorMessage(err));
      throw err;
    } finally {
      setBusyAction(null);
    }
  }, [ensureReadyForWrite, writeContractAsync, waitAndRefresh]);

  const deposit = useCallback(
    async (amountUsdc: string): Promise<Hash> => {
      setError(null);
      setBusyAction('deposit');
      try {
        await ensureReadyForWrite();
        const amount = parseUsdcAmount(amountUsdc);

        if (allowance < amount) {
          setBusyAction('approve');
          const approveHash = await writeContractAsync({
            address: MOCK_USDC,
            abi: mockUsdcAbi,
            functionName: 'approve',
            args: [BOOSTER_VAULT, amount],
            chainId: inkSepolia.id,
          });
          setLastTxHash(approveHash);
          if (publicClient) {
            await publicClient.waitForTransactionReceipt({ hash: approveHash });
          }
          setBusyAction('deposit');
        }

        const hash = await writeContractAsync({
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'deposit',
          args: [amount],
          chainId: inkSepolia.id,
        });
        await waitAndRefresh(hash);
        return hash;
      } catch (err) {
        setError(extractErrorMessage(err));
        throw err;
      } finally {
        setBusyAction(null);
      }
    },
    [ensureReadyForWrite, allowance, writeContractAsync, publicClient, waitAndRefresh],
  );

  const requestWithdraw = useCallback(
    async (amountUsdc: string): Promise<Hash> => {
      setError(null);
      setBusyAction('requestWithdraw');
      try {
        await ensureReadyForWrite();
        const amount = parseUsdcAmount(amountUsdc);
        const hash = await writeContractAsync({
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'requestWithdraw',
          args: [amount],
          chainId: inkSepolia.id,
        });
        await waitAndRefresh(hash);
        return hash;
      } catch (err) {
        setError(extractErrorMessage(err));
        throw err;
      } finally {
        setBusyAction(null);
      }
    },
    [ensureReadyForWrite, writeContractAsync, waitAndRefresh],
  );

  const claimWithdraw = useCallback(async (): Promise<Hash> => {
    setError(null);
    setBusyAction('claimWithdraw');
    try {
      await ensureReadyForWrite();
      const hash = await writeContractAsync({
        address: BOOSTER_VAULT,
        abi: boosterVaultAbi,
        functionName: 'claimWithdraw',
        chainId: inkSepolia.id,
      });
      await waitAndRefresh(hash);
      return hash;
    } catch (err) {
      setError(extractErrorMessage(err));
      throw err;
    } finally {
      setBusyAction(null);
    }
  }, [ensureReadyForWrite, writeContractAsync, waitAndRefresh]);

  const instantWithdraw = useCallback(
    async (amountUsdc: string): Promise<Hash> => {
      setError(null);
      setBusyAction('instantWithdraw');
      try {
        await ensureReadyForWrite();
        const amount = parseUsdcAmount(amountUsdc);
        const hash = await writeContractAsync({
          address: BOOSTER_VAULT,
          abi: boosterVaultAbi,
          functionName: 'instantWithdraw',
          args: [amount],
          chainId: inkSepolia.id,
        });
        await waitAndRefresh(hash);
        return hash;
      } catch (err) {
        setError(extractErrorMessage(err));
        throw err;
      } finally {
        setBusyAction(null);
      }
    },
    [ensureReadyForWrite, writeContractAsync, waitAndRefresh],
  );

  const simulateYield = useCallback(
    async (amountUsdc: string): Promise<Hash> => {
      setError(null);
      setBusyAction('simulateYield');
      try {
        await ensureReadyForWrite();
        const amount = parseUsdcAmount(amountUsdc);
        const hash = await writeContractAsync({
          address: MOCK_TYDRO_POOL,
          abi: mockTydroPoolAbi,
          functionName: 'simulateYield',
          args: [BOOSTER_VAULT, amount],
          chainId: inkSepolia.id,
        });
        await waitAndRefresh(hash);
        return hash;
      } catch (err) {
        setError(extractErrorMessage(err));
        throw err;
      } finally {
        setBusyAction(null);
      }
    },
    [ensureReadyForWrite, writeContractAsync, waitAndRefresh],
  );

  const harvestYield = useCallback(async (): Promise<Hash> => {
    setError(null);
    setBusyAction('harvestYield');
    try {
      await ensureReadyForWrite();
      const hash = await writeContractAsync({
        address: BOOSTER_VAULT,
        abi: boosterVaultAbi,
        functionName: 'harvestYield',
        chainId: inkSepolia.id,
      });
      await waitAndRefresh(hash);
      return hash;
    } catch (err) {
      setError(extractErrorMessage(err));
      throw err;
    } finally {
      setBusyAction(null);
    }
  }, [ensureReadyForWrite, writeContractAsync, waitAndRefresh]);

  return {
    address,
    isConnected,
    isConnecting,
    chainId,
    isWrongChain,

    usdcBalance,
    allowance,
    activePrincipal,
    pendingWithdraw,
    unlockTime,
    boostTier,
    boostBuff,

    totalLiability,
    vaultATokenBalance,
    pendingYield,
    maxDepositPerUser,
    cooldownDuration,
    expressFeeBps,
    tier1Min,
    tier2Min,
    tier3Min,

    isLoading: isGlobalLoading || (Boolean(address) && isUserLoading),
    busyAction,
    error,
    lastTxHash,
    clearError,
    refetchAll,

    connectEvm,
    disconnectEvm,
    switchToInkSepolia,
    mintTestUsdc,
    deposit,
    requestWithdraw,
    claimWithdraw,
    instantWithdraw,
    simulateYield,
    harvestYield,
  };
}
