/**
 * CUSTOM WALLET CONNECT SDK - CORE MODULE
 * 
 * This is the main SDK entry point that provides wallet connection functionality
 * similar to Reown, but with your own backend infrastructure.
 */

import { EventEmitter } from '../utils/EventEmitter';
import { Linking, AppState } from '../utils/ReactNativeMocks';
import { ConnectionManager, APIClient } from './ConnectionManager';
import { StorageManager } from './StorageManager';
import { DeepLinkManager } from './DeepLinkManager';
import { EncryptionManager } from './EncryptionManager';
import { 
  SDKConfig, 
  ConnectionState, 
  WalletInfo, 
  SessionData,
  ConnectOptions,
  MessagePayload 
} from '../types';

export class WalletSDK extends EventEmitter {
  private connectionManager: ConnectionManager | null = null;
  private apiClient: APIClient | null = null;
  private storageManager: StorageManager | null = null;
  private deepLinkManager: DeepLinkManager | null = null;
  private encryptionManager: EncryptionManager | null = null;
  private connectionState: ConnectionState = 'disconnected';
  private currentSession: SessionData | null = null;
  private isInitialized = false;

  public constructor(private config: SDKConfig) {
    super();
    this.validateConfig(config);
    this.setupAppStateListener();
    console.log('🚀 Custom Wallet SDK initialized');
    console.log('📱 Project ID:', config.projectId);
    console.log('🔗 Relay URL:', config.relayUrl);
  }

  /**
   * Initialize the SDK
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('WalletSDK already initialized');
      return;
    }

    try {
      // Initialize managers
      this.storageManager = new StorageManager(this.config.projectId);
      this.encryptionManager = new EncryptionManager();
      this.deepLinkManager = new DeepLinkManager(this.config.projectId, this.config.customScheme);
      this.connectionManager = new ConnectionManager(this.config.relayUrl, this.config.apiKey);
      this.apiClient = new APIClient(this.config.apiUrl, this.config.apiKey);

      // Setup event listeners
      this.setupEventListeners();

      // Restore previous session if exists
      await this.restoreSession();

      this.isInitialized = true;
      console.log('✅ WalletSDK initialized successfully');
      
      this.emit('initialized', { config: this.config });
    } catch (error) {
      console.error('Failed to initialize WalletSDK:', error);
      throw error;
    }
  }

  /**
   * Connect to a wallet
   */
  public async connect(options: ConnectOptions = {}): Promise<SessionData> {
    this.ensureInitialized();
    
    try {
      this.setConnectionState('connecting');
      this.emit('connecting');

      // Generate session proposal
      const sessionProposal = await this.generateSessionProposal(options);
      
      // Create connection URI
      const connectionURI = this.createConnectionURI(sessionProposal);
      
      console.log('📡 Generated connection URI:', connectionURI);
      
      // Handle connection method
      if (options.walletScheme) {
        // Direct wallet connection via deeplink
        await this.connectToWallet(options.walletScheme, connectionURI);
      } else {
        // QR code connection (cross-device)
        this.emit('qrCodeGenerated', { uri: connectionURI });
      }

      // Wait for wallet response
      const session = await this.waitForWalletResponse(sessionProposal.topic);
      
      this.currentSession = session;
      this.setConnectionState('connected');
      
      // Store session for persistence
      await this.storageManager!.storeSession(session);
      
      this.emit('connected', { session });
      console.log('✅ Wallet connected successfully');
      
      return session;
    } catch (error) {
      this.setConnectionState('error');
      this.emit('connectionError', { error });
      console.error('Connection failed:', error);
      throw error;
    }
  }

  /**
   * Disconnect from wallet
   */
  public async disconnect(): Promise<void> {
    this.ensureInitialized();
    
    try {
      if (this.currentSession) {
        // Send disconnect message to wallet
        await this.connectionManager!.sendMessage({
          topic: this.currentSession.topic,
          type: 'session_disconnect',
          payload: { reason: 'User disconnected' }
        });

        // Remove stored session
        await this.storageManager!.removeSession(this.currentSession.topic);
      }

      this.currentSession = null;
      this.setConnectionState('disconnected');
      this.emit('disconnected');
      
      console.log('✅ Wallet disconnected');
    } catch (error) {
      console.error('Disconnect failed:', error);
      throw error;
    }
  }

  /**
   * Send request to connected wallet
   */
  public async sendRequest<T = any>(method: string, params: any[]): Promise<T> {
    this.ensureInitialized();
    
    if (!this.currentSession) {
      throw new Error('No active wallet connection');
    }

    try {
      const request: MessagePayload = {
        topic: this.currentSession.topic,
        type: 'session_request',
        payload: {
          method,
          params,
          id: Date.now(),
          timestamp: Date.now()
        }
      };

      console.log('📤 Sending request to wallet:', method);
      
      const response = await this.connectionManager!.sendMessage(request);
      
      this.emit('requestSent', { method, params });
      
      return response.result;
    } catch (error) {
      this.emit('requestError', { method, error });
      console.error('Request failed:', error);
      throw error;
    }
  }

  /**
   * Get current connection state
   */
  public getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Get current session data
   */
  public getCurrentSession(): SessionData | null {
    return this.currentSession;
  }

  /**
   * Get wallet addresses for connected accounts
   */
  public async getAddresses(): Promise<string[]> {
    this.ensureInitialized();
    
    if (!this.currentSession) {
      throw new Error('No active wallet connection');
    }

    try {
      // If addresses are already available in session
      if (this.currentSession.accounts && this.currentSession.accounts.length > 0) {
        return this.currentSession.accounts;
      }

      // Request addresses from wallet
      const addresses = await this.sendRequest('eth_accounts', []);
      
      // Update session with addresses
      if (this.currentSession) {
        this.currentSession.accounts = addresses;
        await this.storageManager!.storeSession(this.currentSession);
      }

      console.log('📍 Retrieved wallet addresses:', addresses);
      return addresses;
    } catch (error) {
      console.error('Failed to get addresses:', error);
      throw error;
    }
  }

  /**
   * Get primary wallet address
   */
  public async getPrimaryAddress(): Promise<string> {
    const addresses = await this.getAddresses();
    if (addresses.length === 0) {
      throw new Error('No wallet addresses available');
    }
    return addresses[0];
  }

  /**
   * Get wallet balance for an address
   */
  public async getBalance(address?: string): Promise<string> {
    this.ensureInitialized();
    
    if (!this.currentSession) {
      throw new Error('No active wallet connection');
    }

    try {
      const targetAddress = address || await this.getPrimaryAddress();
      const balance = await this.sendRequest('eth_getBalance', [targetAddress, 'latest']);
      
      console.log('💰 Retrieved balance for', targetAddress, ':', balance);
      return balance;
    } catch (error) {
      console.error('Failed to get balance:', error);
      throw error;
    }
  }

  /**
   * Get connected wallet information
   */
  public getWalletInfo(): WalletInfo | null {
    return this.currentSession?.walletInfo || null;
  }

  /**
   * Get available wallets (installed on device)
   */
  public async getAvailableWallets(): Promise<WalletInfo[]> {
    this.ensureInitialized();
    return this.deepLinkManager!.getInstalledWallets();
  }

  /**
   * Check if wallet is connected
   */
  public isConnected(): boolean {
    return this.connectionState === 'connected' && this.currentSession !== null;
  }

  // Private methods

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('WalletSDK not initialized. Call init() first.');
    }
  }

  private setConnectionState(state: ConnectionState): void {
    this.connectionState = state;
    this.emit('stateChanged', { state });
  }

  private setupEventListeners(): void {
    // Connection manager events
    this.connectionManager!.on('message', (message: any) => {
      this.handleIncomingMessage(message);
    });

    this.connectionManager!.on('disconnected', () => {
      this.handleUnexpectedDisconnect();
    });

    // Deep link events using addListener
    this.deepLinkManager!.addListener((url: string) => {
      const parsed = this.deepLinkManager!.parseConnectionURI(url);
      if (parsed) {
        this.handleDeepLink(parsed);
      }
    });
  }

  private setupAppStateListener(): void {
    AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && this.isConnected()) {
        // Reconnect when app becomes active
        this.connectionManager?.reconnect();
      }
    });
  }

  private async generateSessionProposal(options: ConnectOptions) {
    const topic = this.encryptionManager!.generateTopic();
    const symKey = this.encryptionManager!.generateSymKey();
    
    return {
      topic,
      symKey,
      proposer: {
        publicKey: this.encryptionManager!.getPublicKey(),
        metadata: this.config.metadata
      },
      permissions: {
        blockchain: options.chains || ['eip155:1'],
        jsonrpc: {
          methods: options.methods || ['eth_sendTransaction', 'eth_signTransaction', 'personal_sign']
        }
      },
      expiry: Math.floor(Date.now() / 1000) + 300 // 5 minutes
    };
  }

  private createConnectionURI(proposal: any): string {
    const params = new URLSearchParams({
      symKey: proposal.symKey,
      methods: JSON.stringify(proposal.permissions.jsonrpc.methods),
      'relay-protocol': 'custom',
      'relay-data': this.config!.relayUrl,
      expiryTimestamp: proposal.expiry.toString()
    });

    return `wcs:${proposal.topic}@2?${params.toString()}`;
  }

  private async connectToWallet(walletScheme: string, connectionURI: string): Promise<void> {
    const deepLink = `${walletScheme}://wc?uri=${encodeURIComponent(connectionURI)}`;
    
    const canOpen = await Linking.canOpenURL(deepLink);
    if (!canOpen) {
      throw new Error(`Wallet ${walletScheme} is not installed`);
    }

    await Linking.openURL(deepLink);
  }

  private async waitForWalletResponse(topic: string): Promise<SessionData> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, 30000); // 30 seconds

      const handleResponse = (message: any) => {
        if (message.topic === topic && message.type === 'session_approve') {
          clearTimeout(timeout);
          this.connectionManager!.off('message', handleResponse);
          
          const session: SessionData = {
            topic,
            accounts: message.payload.accounts,
            chains: message.payload.chains,
            walletInfo: message.payload.walletMetadata,
            expiry: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
            createdAt: Date.now()
          };
          
          resolve(session);
        } else if (message.topic === topic && message.type === 'session_reject') {
          clearTimeout(timeout);
          this.connectionManager!.off('message', handleResponse);
          reject(new Error('Connection rejected by wallet'));
        }
      };

      this.connectionManager!.on('message', handleResponse);
    });
  }

  private async restoreSession(): Promise<void> {
    try {
      const sessions = await this.storageManager!.getAllSessions();
      const validSession = sessions.find(s => s.expiry > Date.now());
      
      if (validSession) {
        this.currentSession = validSession;
        this.setConnectionState('connected');
        
        // Reconnect to relay
        await this.connectionManager!.subscribe(validSession.topic);
        
        console.log('✅ Session restored from storage');
        this.emit('sessionRestored', { session: validSession });
      }
    } catch (error) {
      console.error('Failed to restore session:', error);
    }
  }

  private handleIncomingMessage(message: MessagePayload): void {
    console.log('📥 Received message:', message.type);
    
    switch (message.type) {
      case 'session_update':
        this.handleSessionUpdate(message);
        break;
      case 'session_event':
        this.handleSessionEvent(message);
        break;
      case 'session_disconnect':
        this.handleSessionDisconnect(message);
        break;
      default:
        console.log('Unhandled message type:', message.type);
    }
  }

  private handleSessionUpdate(message: MessagePayload): void {
    if (this.currentSession && message.topic === this.currentSession.topic) {
      // Update session data
      this.currentSession = { ...this.currentSession, ...message.payload };
      if (this.currentSession) {
        this.storageManager!.storeSession(this.currentSession);
      }
      this.emit('sessionUpdated', { session: this.currentSession });
    }
  }

  private handleSessionEvent(message: MessagePayload): void {
    this.emit('sessionEvent', { 
      event: message.payload.name,
      data: message.payload.data 
    });
  }

  private handleSessionDisconnect(message: MessagePayload): void {
    this.currentSession = null;
    this.setConnectionState('disconnected');
    this.emit('disconnected', { reason: message.payload.reason });
  }

  private handleUnexpectedDisconnect(): void {
    if (this.connectionState === 'connected') {
      this.setConnectionState('disconnected');
      this.emit('connectionLost');
      
      // Attempt to reconnect after delay
      setTimeout(() => {
        if (this.currentSession) {
          this.connectionManager!.reconnect();
        }
      }, 5000);
    }
  }

  private handleDeepLink(data: any): void {
    console.log('🔗 Deep link received:', data);
    this.emit('deepLinkReceived', data);
  }

  /**
   * Validate SDK configuration
   */
  private validateConfig(config: SDKConfig): void {
    if (!config.projectId) {
      throw new Error('Project ID is required');
    }
    if (!config.apiKey) {
      throw new Error('API key is required');
    }
    if (!config.apiUrl) {
      throw new Error('API URL is required');
    }
    if (!config.relayUrl) {
      throw new Error('Relay URL is required');
    }
    if (!config.metadata?.name) {
      throw new Error('App metadata name is required');
    }
    if (!config.metadata?.description) {
      throw new Error('App metadata description is required');
    }
    if (!config.metadata?.url) {
      throw new Error('App metadata URL is required');
    }
    if (!config.metadata?.icons?.length) {
      throw new Error('App metadata icons are required');
    }
  }
}