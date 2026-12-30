export const tydroForkPoolAbi = [
  {
    type: 'function',
    name: 'getReserveNormalizedIncome',
    stateMutability: 'view',
    inputs: [{ name: 'asset', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'getReserveData',
    stateMutability: 'view',
    inputs: [{ name: 'asset', type: 'address' }],
    outputs: [
      { name: '_currentLiquidityRate', type: 'uint256' },
      { name: '_currentVariableBorrowRate', type: 'uint256' },
      { name: '_liquidityIndex', type: 'uint256' },
      { name: 'aTokenAddress', type: 'address' },
      { name: '_lastUpdateTimestamp', type: 'uint40' },
    ],
  },
  {
    type: 'function',
    name: 'getPoolMetrics',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { name: 'totalSupplied', type: 'uint256' },
      { name: 'totalBorrowed', type: 'uint256' },
      { name: 'availableLiquidity', type: 'uint256' },
      { name: 'utilizationBps', type: 'uint256' },
      { name: 'supplyApyRay', type: 'uint256' },
      { name: 'borrowApyRay', type: 'uint256' },
    ],
  },
  {
    type: 'function',
    name: 'supply',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'onBehalfOf', type: 'address' },
      { name: 'referralCode', type: 'uint16' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'withdraw',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'to', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;
