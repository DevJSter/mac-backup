import { ethers } from 'ethers';
import { Linking } from 'react-native';

interface WalletConnection {
  id: string;
  address?: string;
  chainId?: number;
  connected: boolean;
}

interface WSMessage {
  type: 'CONNECT' | 'SIGN' | 'SEND_TRANSACTION' | 'GET_BALANCE' | 'DISCONNECT' | 'CONNECT_RESPONSE' | 'SIGN_RESPONSE' | 'TRANSACTION_RESPONSE' | 'BALANCE_RESPONSE' | 'DISCONNECT_RESPONSE' | 'WALLET_CONNECTED' | 'ERROR' | 'CONNECTION_ESTABLISHED';
  id: string;
  data?: any;
}

class MetaMaskWebSocketClient {
  private ws: WebSocket | null = null;
  private connectionId: string | null = null;
  private serverUrl: string;
  private messageHandlers: Map<string, (data: any) => void> = new Map();
  private connectionPromise: Promise<void> | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor(serverUrl: string = 'ws://localhost:8080') {
    this.serverUrl = serverUrl;
  }

  connect(): Promise<void> {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.serverUrl);

        this.ws.onopen = () => {
          console.log('WebSocket connected to MetaMask server');
          this.reconnectAttempts = 0;
          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('WebSocket connection closed');
          this.connectionPromise = null;
          this.attemptReconnect();
        };

      } catch (error) {
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

      setTimeout(() => {
        this.connect().catch(() => {
          // Reconnection failed, will try again
        });
      }, 1000 * this.reconnectAttempts); // Exponential backoff
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connectionId = null;
    this.connectionPromise = null;
  }

  private handleMessage(data: string): void {
    try {
      const message: WSMessage = JSON.parse(data);
      console.log('Received message:', message);

      switch (message.type) {
        case 'CONNECTION_ESTABLISHED':
          this.connectionId = message.id;
          break;
        case 'CONNECT_RESPONSE':
          this.handleConnectResponse(message);
          break;
        case 'WALLET_CONNECTED':
          this.handleWalletConnected(message);
          break;
        case 'SIGN_RESPONSE':
        case 'TRANSACTION_RESPONSE':
        case 'BALANCE_RESPONSE':
        case 'DISCONNECT_RESPONSE':
        case 'ERROR':
          const handler = this.messageHandlers.get(message.id);
          if (handler) {
            handler(message.data);
            this.messageHandlers.delete(message.id);
          }
          break;
        default:
          console.log(`Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  }

  private handleConnectResponse(message: WSMessage): void {
    const { deepLink, connectionId } = message.data;
    this.connectionId = connectionId;

    // Open MetaMask with deep link
    Linking.openURL(deepLink).catch((error) => {
      console.error('Failed to open MetaMask:', error);
    });
  }

  private handleWalletConnected(message: WSMessage): void {
    const { address, chainId, connected } = message.data;
    console.log('Wallet connected:', { address, chainId, connected });

    // Notify any listeners about wallet connection
    const handler = this.messageHandlers.get('wallet_connected');
    if (handler) {
      handler({ address, chainId, connected });
    }
  }

  async connectWallet(): Promise<{ address: string; chainId: number }> {
    if (!this.connectionId) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      const messageId = this.generateMessageId();

      this.messageHandlers.set('wallet_connected', (data) => {
        if (data.connected) {
          resolve({ address: data.address, chainId: data.chainId });
        } else {
          reject(new Error('Wallet connection failed'));
        }
      });

      this.sendMessage({
        type: 'CONNECT',
        id: messageId
      });

      // Timeout after 30 seconds
      setTimeout(() => {
        this.messageHandlers.delete('wallet_connected');
        reject(new Error('Wallet connection timeout'));
      }, 30000);
    });
  }

  async signMessage(message: string): Promise<string> {
    if (!this.connectionId) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      const messageId = this.generateMessageId();

      this.messageHandlers.set(messageId, (data) => {
        if (data.signature) {
          resolve(data.signature);
        } else if (data.error) {
          reject(new Error(data.error));
        } else {
          reject(new Error('Sign failed'));
        }
      });

      this.sendMessage({
        type: 'SIGN',
        id: messageId,
        data: { message }
      });

      // Timeout after 30 seconds
      setTimeout(() => {
        this.messageHandlers.delete(messageId);
        reject(new Error('Sign timeout'));
      }, 30000);
    });
  }

  async sendTransaction(tx: any): Promise<string> {
    if (!this.connectionId) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      const messageId = this.generateMessageId();

      this.messageHandlers.set(messageId, (data) => {
        if (data.txHash) {
          resolve(data.txHash);
        } else if (data.error) {
          reject(new Error(data.error));
        } else {
          reject(new Error('Transaction failed'));
        }
      });

      this.sendMessage({
        type: 'SEND_TRANSACTION',
        id: messageId,
        data: { transaction: tx }
      });

      // Timeout after 60 seconds
      setTimeout(() => {
        this.messageHandlers.delete(messageId);
        reject(new Error('Transaction timeout'));
      }, 60000);
    });
  }

  async getBalance(address: string): Promise<string> {
    if (!this.connectionId) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      const messageId = this.generateMessageId();

      this.messageHandlers.set(messageId, (data) => {
        if (data.balance) {
          resolve(data.balance);
        } else if (data.error) {
          reject(new Error(data.error));
        } else {
          reject(new Error('Balance retrieval failed'));
        }
      });

      this.sendMessage({
        type: 'GET_BALANCE',
        id: messageId,
        data: { address }
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        this.messageHandlers.delete(messageId);
        reject(new Error('Balance timeout'));
      }, 10000);
    });
  }

  disconnectWallet(): Promise<void> {
    if (!this.connectionId) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const messageId = this.generateMessageId();

      this.messageHandlers.set(messageId, () => {
        resolve();
      });

      this.sendMessage({
        type: 'DISCONNECT',
        id: messageId
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        this.messageHandlers.delete(messageId);
        resolve();
      }, 5000);
    });
  }

  private sendMessage(message: WSMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not connected');
    }
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  getConnectionId(): string | null {
    return this.connectionId;
  }
}

export default MetaMaskWebSocketClient;