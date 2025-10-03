import WebSocket from 'ws';

export interface WalletData {
  address: string;
  chainId: string;
}

export interface TransactionData {
  to: string;
  value?: string;
  data?: string;
  gasLimit?: string;
  gasPrice?: string;
  nonce?: number;
}

export interface ChainData {
  chainId: string;
  chainName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
}

export class MetaMaskWebSocketClient {
  private ws: WebSocket | null = null;
  private serverUrl: string;
  private pendingRequests: Map<string, { resolve: Function; reject: Function; timeout: ReturnType<typeof setTimeout> }> = new Map();
  private requestId: number = 1;

  constructor(serverUrl: string = 'ws://localhost:8080') {
    this.serverUrl = serverUrl;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.serverUrl);

      this.ws.onopen = () => {
        console.log('Connected to MetaMask WebSocket server');
        resolve();
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket connection error:', error);
        reject(error);
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data.toString());
          this.handleMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('Disconnected from MetaMask WebSocket server');
        this.cleanup();
      };
    });
  }

  private handleMessage(message: any) {
    const { id, result, error } = message;

    if (this.pendingRequests.has(id)) {
      const { resolve, reject, timeout } = this.pendingRequests.get(id)!;
      clearTimeout(timeout);
      this.pendingRequests.delete(id);

      if (error) {
        reject(new Error(error.message || 'WebSocket request failed'));
      } else {
        resolve(result);
      }
    }
  }

  private sendRequest(method: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket not connected'));
        return;
      }

      const id = this.requestId++;
      const request = {
        id: id.toString(),
        method,
        params
      };

      // Set up timeout
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id.toString());
        reject(new Error(`Request timeout for method: ${method}`));
      }, 30000); // 30 second timeout

      this.pendingRequests.set(id.toString(), { resolve, reject, timeout });

      this.ws.send(JSON.stringify(request));
    });
  }

  async connectWallet(): Promise<WalletData> {
    return this.sendRequest('connectWallet');
  }

  async disconnectWallet(): Promise<void> {
    return this.sendRequest('disconnectWallet');
  }

  async signMessage(message: string): Promise<string> {
    return this.sendRequest('signMessage', [message]);
  }

  async sendTransaction(transaction: TransactionData): Promise<string> {
    return this.sendRequest('sendTransaction', [transaction]);
  }

  async signTransaction(transaction: TransactionData): Promise<string> {
    return this.sendRequest('signTransaction', [transaction]);
  }

  async signTypedData(typedData: any, version: string = 'V4'): Promise<string> {
    return this.sendRequest('signTypedData', [typedData, version]);
  }

  async switchChain(chainId: string): Promise<void> {
    return this.sendRequest('switchChain', [chainId]);
  }

  async addChain(chainData: ChainData): Promise<void> {
    return this.sendRequest('addChain', [chainData]);
  }

  async getAccounts(): Promise<string[]> {
    return this.sendRequest('getAccounts');
  }

  async getChainId(): Promise<string> {
    return this.sendRequest('getChainId');
  }

  async getBalance(address: string): Promise<string> {
    return this.sendRequest('getBalance', [address]);
  }

  async getBlockNumber(): Promise<number> {
    return this.sendRequest('getBlockNumber');
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.cleanup();
  }

  private cleanup(): void {
    // Clear all pending requests
    for (const [, { reject, timeout }] of this.pendingRequests) {
      clearTimeout(timeout);
      reject(new Error('WebSocket connection closed'));
    }
    this.pendingRequests.clear();
  }
}

export default MetaMaskWebSocketClient;