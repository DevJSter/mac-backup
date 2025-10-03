# MetaMask WebSocket Service

A completely independent WebSocket service that handles MetaMask deep linking operations for React Native applications.

## Features

- 🚀 **Independent Service**: Runs completely separate from your React Native app
- 🔗 **Deep Linking**: Generates MetaMask deep links for all wallet operations
- 📱 **WebSocket Communication**: Real-time communication with your app
- 🔐 **Secure**: Handles all MetaMask interactions through official deep links
- ⚡ **Fast**: Low-latency WebSocket communication

## Supported Operations

- **Wallet Connection**: `CONNECT_WALLET`
- **Message Signing**: `SIGN_MESSAGE`
- **Transaction Signing**: `SIGN_TRANSACTION`
- **Transaction Sending**: `SEND_TRANSACTION`
- **Typed Data Signing**: `SIGN_TYPED_DATA`
- **Account Management**: `GET_ACCOUNTS`
- **Chain Management**: `GET_CHAIN_ID`, `SWITCH_CHAIN`, `ADD_CHAIN`
- **Balance Queries**: `GET_BALANCE`
- **Wallet Disconnection**: `DISCONNECT_WALLET`

## Installation

```bash
cd metamask-service
npm install
```

## Usage

### Starting the Service

```bash
npm start
```

For development with auto-restart:

```bash
npm run dev
```

The service will start on port 8080 by default.

### Connecting from React Native

```javascript
import MetaMaskWebSocketClient from './utils/MetaMaskWebSocketClient';

// Connect to the service
const client = new MetaMaskWebSocketClient('ws://localhost:8080');
await client.connect();

// Connect wallet
const walletData = await client.connectWallet();
console.log('Connected:', walletData);

// Sign a message
const signature = await client.signMessage('Hello, MetaMask!');
console.log('Signature:', signature);

// Send a transaction
const txHash = await client.sendTransaction({
  to: '0x...',
  value: '0x...',
  // ... other tx params
});
console.log('Transaction:', txHash);
```

## API Reference

### WebSocket Messages

#### Client → Server

```javascript
{
  "type": "CONNECT_WALLET",
  "id": "unique-request-id",
  "data": {
    // Optional connection parameters
  }
}

{
  "type": "SIGN_MESSAGE",
  "id": "unique-request-id",
  "data": {
    "message": "Message to sign"
  }
}

{
  "type": "SEND_TRANSACTION",
  "id": "unique-request-id",
  "data": {
    "transaction": {
      "to": "0x...",
      "value": "0x...",
      "data": "0x...",
      // ... other transaction fields
    }
  }
}
```

#### Server → Client

```javascript
{
  "type": "CONNECT_WALLET_RESPONSE",
  "id": "original-request-id",
  "requestId": "server-generated-id",
  "deepLink": "metamask://...",
  "timestamp": "2025-09-24T..."
}

{
  "type": "WALLET_CONNECTED",
  "address": "0x...",
  "accounts": ["0x..."],
  "chainId": "0x1",
  "timestamp": "2025-09-24T..."
}

{
  "type": "SIGN_MESSAGE_SUCCESS",
  "id": "original-request-id",
  "signature": "0x...",
  "timestamp": "2025-09-24T..."
}
```

## Deep Link Format

The service generates MetaMask deep links in the following format:

```
metamask://?dappId=devexpo&action=<action>&<action-specific-params>&callback=<ws-callback-url>
```

### Supported Actions

- `connect` - Connect wallet
- `sign` - Sign message
- `signTransaction` - Sign transaction
- `sendTransaction` - Send transaction
- `signTypedData` - Sign typed data
- `switchChain` - Switch network
- `addChain` - Add custom network

## Architecture

```
┌─────────────────┐    WebSocket    ┌──────────────────────┐
│   React Native  │◄──────────────►│ MetaMask WS Service  │
│      App        │                │                      │
└─────────────────┘                └──────────────────────┘
         │                                   │
         │                                   │
         ▼                                   ▼
┌─────────────────┐    Deep Links   ┌──────────────────────┐
│    MetaMask     │◄──────────────►│    MetaMask App      │
│  Deep Links     │                │                      │
└─────────────────┘                └──────────────────────┘
```

## Configuration

### Environment Variables

- `PORT` - Server port (default: 8080)

### Service Configuration

```javascript
const server = new MetaMaskWebSocketServer(8080); // Custom port
```

## Error Handling

The service includes comprehensive error handling:

- **Connection timeouts**: 30 seconds for connections, 60 seconds for signing
- **Invalid messages**: JSON parsing errors
- **Wallet not connected**: Operations requiring connected wallet
- **MetaMask errors**: Propagated from MetaMask app

## Development

### Project Structure

```
metamask-service/
├── server.js          # Main server file
├── package.json       # Dependencies
└── README.md         # This file
```

### Adding New Operations

1. Add the operation type to the `handleMessage` switch
2. Implement the handler method
3. Add the deep link generation logic
4. Update the client interface

## Security Considerations

- All communication happens over WebSocket (can be upgraded to WSS)
- Deep links are generated server-side to prevent tampering
- Request IDs prevent replay attacks
- Timeouts prevent hanging requests

## Troubleshooting

### Service won't start
- Check if port 8080 is available
- Ensure Node.js version >= 14

### MetaMask deep links not working
- Verify MetaMask app is installed
- Check deep link format in logs
- Ensure callback URLs are correct

### WebSocket connection fails
- Check firewall settings
- Verify service is running
- Check network connectivity

## License

MIT License - feel free to use in your projects!