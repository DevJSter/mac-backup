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
export class WalletSDK extends EventEmitter {
    constructor(config) {
        super();
        this.config = config;
        this.connectionManager = null;
        this.apiClient = null;
        this.storageManager = null;
        this.deepLinkManager = null;
        this.encryptionManager = null;
        this.connectionState = 'disconnected';
        this.currentSession = null;
        this.isInitialized = false;
        this.validateConfig(config);
        this.setupAppStateListener();
        console.log('🚀 Custom Wallet SDK initialized');
        console.log('📱 Project ID:', config.projectId);
        console.log('🔗 Relay URL:', config.relayUrl);
    }
    /**
     * Initialize the SDK
     */
    async initialize() {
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
        }
        catch (error) {
            console.error('Failed to initialize WalletSDK:', error);
            throw error;
        }
    }
    /**
     * Connect to a wallet
     */
    async connect(options = {}) {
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
            }
            else {
                // QR code connection (cross-device)
                this.emit('qrCodeGenerated', { uri: connectionURI });
            }
            // Wait for wallet response
            const session = await this.waitForWalletResponse(sessionProposal.topic);
            this.currentSession = session;
            this.setConnectionState('connected');
            // Store session for persistence
            await this.storageManager.storeSession(session);
            this.emit('connected', { session });
            console.log('✅ Wallet connected successfully');
            return session;
        }
        catch (error) {
            this.setConnectionState('error');
            this.emit('connectionError', { error });
            console.error('Connection failed:', error);
            throw error;
        }
    }
    /**
     * Disconnect from wallet
     */
    async disconnect() {
        this.ensureInitialized();
        try {
            if (this.currentSession) {
                // Send disconnect message to wallet
                await this.connectionManager.sendMessage({
                    topic: this.currentSession.topic,
                    type: 'session_disconnect',
                    payload: { reason: 'User disconnected' }
                });
                // Remove stored session
                await this.storageManager.removeSession(this.currentSession.topic);
            }
            this.currentSession = null;
            this.setConnectionState('disconnected');
            this.emit('disconnected');
            console.log('✅ Wallet disconnected');
        }
        catch (error) {
            console.error('Disconnect failed:', error);
            throw error;
        }
    }
    /**
     * Send request to connected wallet
     */
    async sendRequest(method, params) {
        this.ensureInitialized();
        if (!this.currentSession) {
            throw new Error('No active wallet connection');
        }
        try {
            const request = {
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
            const response = await this.connectionManager.sendMessage(request);
            this.emit('requestSent', { method, params });
            return response.result;
        }
        catch (error) {
            this.emit('requestError', { method, error });
            console.error('Request failed:', error);
            throw error;
        }
    }
    /**
     * Get current connection state
     */
    getConnectionState() {
        return this.connectionState;
    }
    /**
     * Get current session data
     */
    getCurrentSession() {
        return this.currentSession;
    }
    /**
     * Get wallet addresses for connected accounts
     */
    async getAddresses() {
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
                await this.storageManager.storeSession(this.currentSession);
            }
            console.log('📍 Retrieved wallet addresses:', addresses);
            return addresses;
        }
        catch (error) {
            console.error('Failed to get addresses:', error);
            throw error;
        }
    }
    /**
     * Get primary wallet address
     */
    async getPrimaryAddress() {
        const addresses = await this.getAddresses();
        if (addresses.length === 0) {
            throw new Error('No wallet addresses available');
        }
        return addresses[0];
    }
    /**
     * Get wallet balance for an address
     */
    async getBalance(address) {
        this.ensureInitialized();
        if (!this.currentSession) {
            throw new Error('No active wallet connection');
        }
        try {
            const targetAddress = address || await this.getPrimaryAddress();
            const balance = await this.sendRequest('eth_getBalance', [targetAddress, 'latest']);
            console.log('💰 Retrieved balance for', targetAddress, ':', balance);
            return balance;
        }
        catch (error) {
            console.error('Failed to get balance:', error);
            throw error;
        }
    }
    /**
     * Get connected wallet information
     */
    getWalletInfo() {
        return this.currentSession?.walletInfo || null;
    }
    /**
     * Get available wallets (installed on device)
     */
    async getAvailableWallets() {
        this.ensureInitialized();
        return this.deepLinkManager.getInstalledWallets();
    }
    /**
     * Check if wallet is connected
     */
    isConnected() {
        return this.connectionState === 'connected' && this.currentSession !== null;
    }
    // Private methods
    ensureInitialized() {
        if (!this.isInitialized) {
            throw new Error('WalletSDK not initialized. Call init() first.');
        }
    }
    setConnectionState(state) {
        this.connectionState = state;
        this.emit('stateChanged', { state });
    }
    setupEventListeners() {
        // Connection manager events
        this.connectionManager.on('message', (message) => {
            this.handleIncomingMessage(message);
        });
        this.connectionManager.on('disconnected', () => {
            this.handleUnexpectedDisconnect();
        });
        // Deep link events using addListener
        this.deepLinkManager.addListener((url) => {
            const parsed = this.deepLinkManager.parseConnectionURI(url);
            if (parsed) {
                this.handleDeepLink(parsed);
            }
        });
    }
    setupAppStateListener() {
        AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active' && this.isConnected()) {
                // Reconnect when app becomes active
                this.connectionManager?.reconnect();
            }
        });
    }
    async generateSessionProposal(options) {
        const topic = this.encryptionManager.generateTopic();
        const symKey = this.encryptionManager.generateSymKey();
        return {
            topic,
            symKey,
            proposer: {
                publicKey: this.encryptionManager.getPublicKey(),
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
    createConnectionURI(proposal) {
        const params = new URLSearchParams({
            symKey: proposal.symKey,
            methods: JSON.stringify(proposal.permissions.jsonrpc.methods),
            'relay-protocol': 'custom',
            'relay-data': this.config.relayUrl,
            expiryTimestamp: proposal.expiry.toString()
        });
        return `wcs:${proposal.topic}@2?${params.toString()}`;
    }
    async connectToWallet(walletScheme, connectionURI) {
        const deepLink = `${walletScheme}://wc?uri=${encodeURIComponent(connectionURI)}`;
        const canOpen = await Linking.canOpenURL(deepLink);
        if (!canOpen) {
            throw new Error(`Wallet ${walletScheme} is not installed`);
        }
        await Linking.openURL(deepLink);
    }
    async waitForWalletResponse(topic) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Connection timeout'));
            }, 30000); // 30 seconds
            const handleResponse = (message) => {
                if (message.topic === topic && message.type === 'session_approve') {
                    clearTimeout(timeout);
                    this.connectionManager.off('message', handleResponse);
                    const session = {
                        topic,
                        accounts: message.payload.accounts,
                        chains: message.payload.chains,
                        walletInfo: message.payload.walletMetadata,
                        expiry: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
                        createdAt: Date.now()
                    };
                    resolve(session);
                }
                else if (message.topic === topic && message.type === 'session_reject') {
                    clearTimeout(timeout);
                    this.connectionManager.off('message', handleResponse);
                    reject(new Error('Connection rejected by wallet'));
                }
            };
            this.connectionManager.on('message', handleResponse);
        });
    }
    async restoreSession() {
        try {
            const sessions = await this.storageManager.getAllSessions();
            const validSession = sessions.find(s => s.expiry > Date.now());
            if (validSession) {
                this.currentSession = validSession;
                this.setConnectionState('connected');
                // Reconnect to relay
                await this.connectionManager.subscribe(validSession.topic);
                console.log('✅ Session restored from storage');
                this.emit('sessionRestored', { session: validSession });
            }
        }
        catch (error) {
            console.error('Failed to restore session:', error);
        }
    }
    handleIncomingMessage(message) {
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
    handleSessionUpdate(message) {
        if (this.currentSession && message.topic === this.currentSession.topic) {
            // Update session data
            this.currentSession = { ...this.currentSession, ...message.payload };
            if (this.currentSession) {
                this.storageManager.storeSession(this.currentSession);
            }
            this.emit('sessionUpdated', { session: this.currentSession });
        }
    }
    handleSessionEvent(message) {
        this.emit('sessionEvent', {
            event: message.payload.name,
            data: message.payload.data
        });
    }
    handleSessionDisconnect(message) {
        this.currentSession = null;
        this.setConnectionState('disconnected');
        this.emit('disconnected', { reason: message.payload.reason });
    }
    handleUnexpectedDisconnect() {
        if (this.connectionState === 'connected') {
            this.setConnectionState('disconnected');
            this.emit('connectionLost');
            // Attempt to reconnect after delay
            setTimeout(() => {
                if (this.currentSession) {
                    this.connectionManager.reconnect();
                }
            }, 5000);
        }
    }
    handleDeepLink(data) {
        console.log('🔗 Deep link received:', data);
        this.emit('deepLinkReceived', data);
    }
    /**
     * Validate SDK configuration
     */
    validateConfig(config) {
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
