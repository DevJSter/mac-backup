/**
 * CUSTOM WALLET SDK - Main Entry Point
 * 
 * A complete wallet connection SDK similar to Reown/WalletConnect
 * but with your own backend infrastructure and customizable features.
 */

// SDK Entry Point

// Core SDK
export { WalletSDK } from './core/WalletSDK';

// Individual Managers (for advanced usage)
export { ConnectionManager, APIClient } from './core/ConnectionManager';
export { StorageManager } from './core/StorageManager';
export { DeepLinkManager } from './core/DeepLinkManager';
export { EncryptionManager } from './core/EncryptionManager';

// Utilities
export { EventEmitter } from './utils/EventEmitter';

// Types and Interfaces
export type {
  SDKConfig,
  ConnectionState,
  WalletInfo,
  SessionData,
  ConnectOptions,
  MessagePayload,
  WebSocketMessage,
  APIResponse,
  DeepLinkResponse,
  StorageKeys
} from './types';

// Error Classes
export {
  SDKError,
  ConnectionError,
  ValidationError,
  TimeoutError
} from './types';

// Constants
export const SDK_VERSION = '1.0.0';
export const PROTOCOL_VERSION = '2.0';

/**
 * Quick Start Example:
 * 
 * ```typescript
 * import { WalletSDK } from './sdk';
 * 
 * const sdk = new WalletSDK({
 *   projectId: 'your-project-id',
 *   relayUrl: 'wss://your-relay-server.com',
 *   apiUrl: 'https://your-api-server.com',
 *   apiKey: 'your-api-key',
 *   metadata: {
 *     name: 'Your DApp',
 *     description: 'Your decentralized application',
 *     url: 'https://yourdapp.com',
 *     icons: ['https://yourdapp.com/icon.png']
 *   }
 * });
 * 
 * // Initialize SDK
 * await sdk.initialize();
 * 
 * // Connect to wallet
 * const session = await sdk.connect({
 *   chains: ['eip155:1'],
 *   methods: ['eth_sendTransaction', 'personal_sign'],
 *   events: ['accountsChanged', 'chainChanged']
 * });
 * 
 * console.log('Connected:', session);
 * ```
 */