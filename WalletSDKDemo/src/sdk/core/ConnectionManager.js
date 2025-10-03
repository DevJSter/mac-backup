/**
 * CONNECTION MANAGER - Handles WebSocket communication with relay server
 */
// Connection Manager
import { EventEmitter } from '../utils/EventEmitter';
export class ConnectionManager extends EventEmitter {
    constructor(relayUrl, apiKey) {
        super();
        this.relayUrl = relayUrl;
        this.apiKey = apiKey;
        this.ws = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        this.isConnecting = false;
        this.subscriptions = new Set();
        this.messageHandlers = new Map();
        this.connect();
    }
    /**
     * Connect to WebSocket relay server
     */
    async connect() {
        if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
            return;
        }
        this.isConnecting = true;
        try {
            console.log('🔌 Connecting to relay server:', this.relayUrl);
            const wsUrl = new URL(this.relayUrl);
            wsUrl.searchParams.set('apiKey', this.apiKey);
            this.ws = new WebSocket(wsUrl.toString());
            this.ws.onopen = () => {
                console.log('✅ Connected to relay server');
                this.isConnecting = false;
                this.reconnectAttempts = 0;
                this.emit('connected');
                // Re-subscribe to topics
                this.subscriptions.forEach(topic => {
                    this.subscribe(topic);
                });
            };
            this.ws.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    this.handleMessage(message);
                }
                catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };
            this.ws.onclose = (event) => {
                console.log('🔌 WebSocket connection closed:', event.code, event.reason);
                this.isConnecting = false;
                this.ws = null;
                if (event.code !== 1000) { // Not a normal closure
                    this.handleDisconnect();
                }
            };
            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.isConnecting = false;
                this.emit('error', error);
            };
        }
        catch (error) {
            console.error('Failed to connect to relay server:', error);
            this.isConnecting = false;
            this.handleDisconnect();
        }
    }
    /**
     * Subscribe to a topic for receiving messages
     */
    async subscribe(topic) {
        this.subscriptions.add(topic);
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const subscribeMessage = {
                id: this.generateId(),
                method: 'subscribe',
                params: { topic }
            };
            this.ws.send(JSON.stringify(subscribeMessage));
            console.log('📡 Subscribed to topic:', topic.slice(0, 8) + '...');
        }
    }
    /**
     * Unsubscribe from a topic
     */
    async unsubscribe(topic) {
        this.subscriptions.delete(topic);
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const unsubscribeMessage = {
                id: this.generateId(),
                method: 'unsubscribe',
                params: { topic }
            };
            this.ws.send(JSON.stringify(unsubscribeMessage));
            console.log('📡 Unsubscribed from topic:', topic.slice(0, 8) + '...');
        }
    }
    /**
     * Send message to relay server
     */
    async sendMessage(payload) {
        return new Promise((resolve, reject) => {
            if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
                reject(new Error('WebSocket not connected'));
                return;
            }
            const messageId = this.generateId();
            const message = {
                id: messageId,
                method: 'publish',
                params: {
                    topic: payload.topic,
                    message: JSON.stringify(payload),
                    ttl: 300000 // 5 minutes
                }
            };
            // Set up response handler
            const timeout = setTimeout(() => {
                this.messageHandlers.delete(messageId);
                reject(new Error('Message timeout'));
            }, 30000);
            this.messageHandlers.set(messageId, (response) => {
                clearTimeout(timeout);
                this.messageHandlers.delete(messageId);
                if (response.error) {
                    reject(new Error(response.error.message));
                }
                else {
                    resolve(response.result);
                }
            });
            this.ws.send(JSON.stringify(message));
            console.log('📤 Sent message:', payload.type);
        });
    }
    /**
     * Reconnect to relay server
     */
    async reconnect() {
        if (this.isConnecting) {
            return;
        }
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        await this.connect();
    }
    /**
     * Disconnect from relay server
     */
    disconnect() {
        this.subscriptions.clear();
        this.messageHandlers.clear();
        if (this.ws) {
            this.ws.close(1000, 'Normal closure');
            this.ws = null;
        }
    }
    /**
     * Check if connected to relay server
     */
    isConnected() {
        return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
    }
    // Private methods
    handleMessage(message) {
        console.log('📥 Received message:', message.type || message.id);
        // Handle response to our request
        if (message.id && this.messageHandlers.has(message.id)) {
            const handler = this.messageHandlers.get(message.id);
            handler(message);
            return;
        }
        // Handle incoming message for subscribed topic
        if (message.topic && this.subscriptions.has(message.topic)) {
            try {
                const payload = JSON.parse(message.payload || '{}');
                this.emit('message', {
                    topic: message.topic,
                    type: payload.type,
                    payload: payload.payload || payload,
                    timestamp: message.timestamp
                });
            }
            catch (error) {
                console.error('Failed to parse message payload:', error);
            }
        }
    }
    handleDisconnect() {
        this.emit('disconnected');
        // Attempt to reconnect with exponential backoff
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
            this.reconnectAttempts++;
            console.log(`🔄 Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
            setTimeout(() => {
                this.connect();
            }, delay);
        }
        else {
            console.error('❌ Max reconnection attempts reached');
            this.emit('maxReconnectAttemptsReached');
        }
    }
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
}
/**
 * REST API CLIENT - Handles HTTP requests to backend
 */
export class APIClient {
    constructor(baseUrl, apiKey) {
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
    }
    /**
     * Create new session
     */
    async createSession(data) {
        return this.request('POST', '/api/sessions', data);
    }
    /**
     * Get session details
     */
    async getSession(topic) {
        return this.request('GET', `/api/sessions/${topic}`);
    }
    /**
     * Delete session
     */
    async deleteSession(topic) {
        return this.request('DELETE', `/api/sessions/${topic}`);
    }
    /**
     * Get available wallets
     */
    async getWallets() {
        return this.request('GET', '/api/wallets');
    }
    // Private methods
    async request(method, path, data) {
        try {
            const url = `${this.baseUrl}${path}`;
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
                'User-Agent': 'Custom-Wallet-SDK/1.0.0'
            };
            const options = {
                method,
                headers,
            };
            if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
                options.body = JSON.stringify(data);
            }
            console.log(`📡 ${method} ${url}`);
            const response = await fetch(url, options);
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error?.message || `HTTP ${response.status}`);
            }
            return result;
        }
        catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }
}
