# Web3 Wallet App with Alchemy Provider

This React Native app demonstrates how to integrate Web3 wallet functionality using Alchemy as the RPC provider.

## Services

### WalletService.ts
- Uses Web3Modal for wallet connections (MetaMask, WalletConnect, etc.)
- Configured to use Alchemy RPC URLs for better performance and reliability
- Provides both wallet connection and read-only blockchain operations

### ethersServices.ts
- Direct connection to Alchemy for read-only blockchain operations
- Example of fetching latest block number

## Alchemy Provider Setup

The app uses Alchemy's Ethereum Mainnet RPC endpoint:
```
https://eth-mainnet.g.alchemy.com/v2/YOUR_ALCHEMY_API_KEY
```

### To use your own Alchemy API key:
1. Get your API key from [Alchemy Dashboard](https://dashboard.alchemy.com/)
2. Replace `YOUR_ALCHEMY_API_KEY` in both service files with your actual key
3. The current setup uses: `hArYCRb37lmkWRshxVojE` (replace with your key)

## Features

- Connect to Web3 wallets (MetaMask, WalletConnect)
- Display latest block number
- Show wallet balance
- Read blockchain data using Alchemy

## Usage

```typescript
import { connectWallet, getBalance } from './services/WalletService';
import { getLatestBlock } from './services/ethersServices';

// Connect wallet
const result = await connectWallet();

// Get balance using Alchemy
const balance = await getBalance(walletAddress);

// Get latest block
const blockNumber = await getLatestBlock();
```</content>
<parameter name="filePath">/Users/qoneqt/Desktop/devexpo/WALLET_README.md