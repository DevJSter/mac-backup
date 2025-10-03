/**
 * CONNECTION MANAGER - Handles WebSocket communication with relay server
 */
import { EventEmitter } from '../utils/EventEmitter';
import { MessagePayload, APIResponse } from '../types';
export declare class ConnectionManager extends EventEmitter {
    private relayUrl;
    private apiKey;
    private ws;
    private reconnectAttempts;
    private maxReconnectAttempts;
    private reconnectDelay;
    private isConnecting;
    private subscriptions;
    private messageHandlers;
    constructor(relayUrl: string, apiKey: string);
    /**
     * Connect to WebSocket relay server
     */
    private connect;
    /**
     * Subscribe to a topic for receiving messages
     */
    subscribe(topic: string): Promise<void>;
    /**
     * Unsubscribe from a topic
     */
    unsubscribe(topic: string): Promise<void>;
    /**
     * Send message to relay server
     */
    sendMessage(payload: MessagePayload): Promise<any>;
    /**
     * Reconnect to relay server
     */
    reconnect(): Promise<void>;
    /**
     * Disconnect from relay server
     */
    disconnect(): void;
    /**
     * Check if connected to relay server
     */
    isConnected(): boolean;
    private handleMessage;
    private handleDisconnect;
    private generateId;
}
/**
 * REST API CLIENT - Handles HTTP requests to backend
 */
export declare class APIClient {
    private baseUrl;
    private apiKey;
    constructor(baseUrl: string, apiKey: string);
    /**
     * Create new session
     */
    createSession(data: any): Promise<APIResponse>;
    /**
     * Get session details
     */
    getSession(topic: string): Promise<APIResponse>;
    /**
     * Delete session
     */
    deleteSession(topic: string): Promise<APIResponse>;
    /**
     * Get available wallets
     */
    getWallets(): Promise<APIResponse>;
    private request;
}
//# sourceMappingURL=ConnectionManager.d.ts.map