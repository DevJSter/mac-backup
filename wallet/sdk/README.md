# Custom Wallet Connect SDK

React Native SDK for wallet connections with your own backend infrastructure.

## Installation

```bash
npm install @yourcompany/wallet-connect-sdk
```

## Usage

```typescript
import { WalletSDK } from '@yourcompany/wallet-connect-sdk';

// Initialize the SDK
WalletSDK.init({
  apiKey: 'your-api-key',
  relayUrl: 'wss://your-relay.com',
  appScheme: 'yourapp://',
});

// Connect to wallet
const connection = await WalletSDK.connect();
```

## Features

- Custom relay server
- End-to-end encryption
- Session persistence
- Deeplink handling
- Wallet detection
- TypeScript support

## Documentation

See [docs](../docs/) for complete API reference.
