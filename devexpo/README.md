# DevExpo - Independent MetaMask WebSocket Integration# Welcome to your Expo app 👋



A React Native/Expo app with completely independent MetaMask integration using WebSocket deep linking, without any MetaMask SDK dependencies.This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).



## Architecture Overview## Get started



This app uses a custom WebSocket-based service (`metamask-service/`) that handles all MetaMask operations through deep links exclusively. The service generates `metamask://` URLs for all wallet operations and communicates with the React Native app via WebSocket.1. Install dependencies



### Key Features   ```bash

   npm install

- **Independent Service**: No MetaMask SDK dependencies   ```

- **WebSocket Communication**: Real-time bidirectional communication

- **Deep Linking**: All operations use MetaMask deep links (`metamask://`)2. Start the app

- **Cross-Platform**: Works on iOS, Android, and Web

- **Comprehensive Operations**: Connect, sign, transactions, chain management, etc.   ```bash

   npx expo start

## Project Structure   ```



```In the output, you'll find options to open the app in a

devexpo/

├── metamask-service/          # Independent MetaMask WebSocket service- [development build](https://docs.expo.dev/develop/development-builds/introduction/)

│   ├── server.js             # WebSocket server with deep linking- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)

│   ├── package.json          # Service dependencies- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)

│   └── README.md             # Service documentation- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

├── app/

│   ├── _layout.tsx           # App layout with WebSocket initializationYou can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

│   ├── index.tsx             # Main app with wallet connection

│   └── services/## Get a fresh project

│       └── WalletService.ts  # WebSocket-based wallet operations

├── utils/When you're ready, run:

│   └── MetaMaskWebSocketClient.ts  # WebSocket client for React Native

└── package.json              # Main app dependencies```bash

```npm run reset-project

```

## Getting Started

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Prerequisites

## Learn more

- Node.js 18+

- npm or yarnTo learn more about developing your project with Expo, look at the following resources:

- Expo CLI

- MetaMask mobile app (for mobile testing)- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).

- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

### Installation

## Join the community

1. **Install main app dependencies**

   ```bashJoin our community of developers creating universal apps.

   npm install

   ```- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.

- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

2. **Install MetaMask service dependencies**

   ```bash
   cd metamask-service
   npm install
   cd ..
   ```

### Running the App

1. **Start the MetaMask WebSocket service**
   ```bash
   npm run start:metamask
   ```
   This starts the WebSocket server on `ws://localhost:8080`

2. **Start the Expo app**
   ```bash
   npm start
   ```

3. **Run on your platform**
   - iOS: `npm run ios`
   - Android: `npm run android`
   - Web: `npm run web`

## MetaMask Service API

The WebSocket service supports the following operations:

### Connection
- `connectWallet()` - Connect to MetaMask wallet
- `disconnectWallet()` - Disconnect wallet
- `getAccounts()` - Get connected accounts
- `getChainId()` - Get current chain ID

### Signing Operations
- `signMessage(message)` - Sign a plain text message
- `signTypedData(data, version)` - Sign typed data (EIP-712)
- `signTransaction(tx)` - Sign a transaction

### Transaction Operations
- `sendTransaction(tx)` - Send a transaction

### Chain Management
- `switchChain(chainId)` - Switch to a different chain
- `addChain(chainData)` - Add a custom chain

### Read Operations
- `getBalance(address)` - Get account balance
- `getBlockNumber()` - Get latest block number

## WebSocket Message Format

### Request Format
```json
{
  "id": "123",
  "method": "connectWallet",
  "params": []
}
```

### Response Format
```json
{
  "id": "123",
  "result": {
    "address": "0x...",
    "chainId": "0x1"
  }
}
```

## Deep Link Examples

The service generates MetaMask deep links like:

```
metamask://connect?redirect=devexpo://&dappName=DevExpo
metamask://sign?message=Hello%20World&redirect=devexpo://
metamask://send?to=0x...&value=0x...&redirect=devexpo://
```

## Development

### Adding New Operations

1. Add the method to `metamask-service/server.js`
2. Update `MetaMaskWebSocketClient.ts` with the new method
3. Add the function to `WalletService.ts`

### Testing

- Use the Expo development build for testing
- Install MetaMask mobile app for deep link testing
- Check WebSocket connection logs in the terminal

## Troubleshooting

### WebSocket Connection Issues
- Ensure the MetaMask service is running on port 8080
- Check firewall settings for WebSocket connections
- Verify the service is accessible from the device/emulator

### Deep Link Issues
- Ensure MetaMask app is installed
- Check that the app scheme is properly configured
- Verify deep link URLs are correctly formatted

### Build Issues
- Clear Metro cache: `npx expo start --clear`
- Reset project: `npm run reset-project`

## License

This project is licensed under the MIT License.