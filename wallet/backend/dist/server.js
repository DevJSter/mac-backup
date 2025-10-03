"use strict";
/**
 * CUSTOM WALLET CONNECT BACKEND SERVER
 *
 * WebSocket relay server and REST API for wallet connections
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const ws_1 = __importDefault(require("ws"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const uuid_1 = require("uuid");
// Load environment variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
const wss = new ws_1.default.Server({ server });
// Middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// In-memory storage for demo (use MongoDB in production)
const sessions = new Map();
const clients = new Map();
// API Routes
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});
// Create new session
app.post('/api/sessions', (req, res) => {
    try {
        const sessionId = (0, uuid_1.v4)();
        const session = {
            id: sessionId,
            topic: req.body.topic || (0, uuid_1.v4)(),
            metadata: req.body.metadata || {},
            permissions: req.body.permissions || {},
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
            status: 'pending'
        };
        sessions.set(sessionId, session);
        console.log('📝 Created session:', sessionId);
        res.status(201).json({ success: true, session });
    }
    catch (error) {
        console.error('Failed to create session:', error);
        res.status(500).json({ error: 'Failed to create session' });
    }
});
// Get session
app.get('/api/sessions/:id', (req, res) => {
    try {
        const session = sessions.get(req.params.id);
        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }
        res.json({ success: true, session });
    }
    catch (error) {
        console.error('Failed to get session:', error);
        res.status(500).json({ error: 'Failed to get session' });
    }
});
// Delete session
app.delete('/api/sessions/:id', (req, res) => {
    try {
        const deleted = sessions.delete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: 'Session not found' });
        }
        console.log('🗑️ Deleted session:', req.params.id);
        res.json({ success: true, message: 'Session deleted' });
    }
    catch (error) {
        console.error('Failed to delete session:', error);
        res.status(500).json({ error: 'Failed to delete session' });
    }
});
// Get available wallets
app.get('/api/wallets', (req, res) => {
    try {
        const wallets = [
            {
                id: 'metamask',
                name: 'MetaMask',
                description: 'Connect with MetaMask wallet',
                icon: 'https://raw.githubusercontent.com/MetaMask/brand-resources/master/SVG/metamask-fox.svg',
                chains: ['eip155:1', 'eip155:137', 'eip155:56'],
                methods: ['eth_sendTransaction', 'personal_sign', 'eth_signTypedData', 'eth_accounts', 'eth_getBalance'],
                events: ['accountsChanged', 'chainChanged'],
                mobile: {
                    native: 'metamask://',
                    universal: 'https://metamask.app.link/'
                },
                app: {
                    ios: 'https://apps.apple.com/app/metamask/id1438144202',
                    android: 'https://play.google.com/store/apps/details?id=io.metamask'
                }
            },
            {
                id: 'trust',
                name: 'Trust Wallet',
                description: 'Connect with Trust Wallet',
                icon: 'https://trustwallet.com/assets/images/media/assets/trust_platform.svg',
                chains: ['eip155:1', 'eip155:56', 'eip155:137'],
                methods: ['eth_sendTransaction', 'personal_sign', 'eth_signTypedData', 'eth_accounts', 'eth_getBalance'],
                events: ['accountsChanged', 'chainChanged'],
                mobile: {
                    native: 'trust://',
                    universal: 'https://link.trustwallet.com/'
                },
                app: {
                    ios: 'https://apps.apple.com/app/trust-crypto-bitcoin-wallet/id1288339409',
                    android: 'https://play.google.com/store/apps/details?id=com.wallet.crypto.trustapp'
                }
            },
            {
                id: 'coinbase',
                name: 'Coinbase Wallet',
                description: 'Connect with Coinbase Wallet',
                icon: 'https://avatars.githubusercontent.com/u/11859366',
                chains: ['eip155:1', 'eip155:137', 'eip155:56'],
                methods: ['eth_sendTransaction', 'personal_sign', 'eth_signTypedData', 'eth_accounts', 'eth_getBalance'],
                events: ['accountsChanged', 'chainChanged'],
                mobile: {
                    native: 'cbwallet://',
                    universal: 'https://go.cb-w.com/'
                },
                app: {
                    ios: 'https://apps.apple.com/app/coinbase-wallet/id1278383455',
                    android: 'https://play.google.com/store/apps/details?id=org.toshi'
                }
            }
        ];
        res.json({ success: true, wallets });
    }
    catch (error) {
        console.error('Failed to get wallets:', error);
        res.status(500).json({ error: 'Failed to get wallets' });
    }
});
// Handle wallet connection result from frontend
app.post('/api/wallets/connect', (req, res) => {
    try {
        const { sessionId, accounts, chainId, walletType } = req.body;
        if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
        }
        if (!accounts || !accounts.length) {
            return res.status(400).json({ error: 'No accounts provided from wallet' });
        }
        // Update session with real wallet connection data
        const session = sessions.get(sessionId);
        if (session) {
            session.accounts = accounts;
            session.chainId = chainId || '0x1';
            session.walletType = walletType;
            session.status = 'connected';
            session.connectedAt = new Date().toISOString();
            sessions.set(sessionId, session);
            console.log(`� Wallet connected for session ${sessionId}:`);
            console.log(`  Wallet: ${walletType}`);
            console.log(`  Accounts: ${accounts.join(', ')}`);
            console.log(`  Chain ID: ${chainId}`);
        }
        res.json({
            success: true,
            message: 'Wallet connected successfully',
            session: session
        });
    }
    catch (error) {
        console.error('Failed to handle wallet connection:', error);
        res.status(500).json({ error: 'Failed to get addresses' });
    }
});
// WebSocket connection handling
wss.on('connection', (ws, req) => {
    const clientId = (0, uuid_1.v4)();
    const apiKey = req.url?.split('apiKey=')[1]?.split('&')[0];
    console.log('🔌 New WebSocket connection:', clientId);
    if (!apiKey) {
        ws.close(1008, 'API key required');
        return;
    }
    clients.set(clientId, {
        ws,
        apiKey,
        topics: new Set(),
        connectedAt: new Date()
    });
    ws.on('message', async (data) => {
        try {
            const message = JSON.parse(data.toString());
            console.log('📥 Received message:', message.method, message.id);
            await handleWebSocketMessage(clientId, message);
        }
        catch (error) {
            console.error('Failed to handle message:', error);
            ws.send(JSON.stringify({
                id: null,
                error: { code: -32700, message: 'Parse error' }
            }));
        }
    });
    ws.on('close', () => {
        console.log('🔌 WebSocket disconnected:', clientId);
        clients.delete(clientId);
    });
    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        clients.delete(clientId);
    });
    // Send welcome message
    ws.send(JSON.stringify({
        type: 'connection',
        message: 'Connected to Custom Wallet Relay',
        clientId,
        timestamp: new Date().toISOString()
    }));
});
// Handle WebSocket messages
async function handleWebSocketMessage(clientId, message) {
    const client = clients.get(clientId);
    if (!client)
        return;
    const { ws } = client;
    switch (message.method) {
        case 'subscribe':
            const topic = message.params?.topic;
            if (topic) {
                client.topics.add(topic);
                console.log('📡 Client subscribed to topic:', topic.slice(0, 8) + '...');
                ws.send(JSON.stringify({
                    id: message.id,
                    result: { success: true, topic }
                }));
            }
            break;
        case 'unsubscribe':
            const unsubTopic = message.params?.topic;
            if (unsubTopic) {
                client.topics.delete(unsubTopic);
                console.log('📡 Client unsubscribed from topic:', unsubTopic.slice(0, 8) + '...');
                ws.send(JSON.stringify({
                    id: message.id,
                    result: { success: true, topic: unsubTopic }
                }));
            }
            break;
        case 'publish':
            const { topic: pubTopic, message: pubMessage, ttl } = message.params || {};
            if (pubTopic && pubMessage) {
                console.log('📤 Publishing message to topic:', pubTopic.slice(0, 8) + '...');
                // Forward message to all clients subscribed to this topic
                let delivered = 0;
                for (const [otherId, otherClient] of clients.entries()) {
                    if (otherId !== clientId && otherClient.topics.has(pubTopic)) {
                        try {
                            otherClient.ws.send(JSON.stringify({
                                topic: pubTopic,
                                payload: pubMessage,
                                timestamp: new Date().toISOString()
                            }));
                            delivered++;
                        }
                        catch (error) {
                            console.error('Failed to deliver message:', error);
                        }
                    }
                }
                ws.send(JSON.stringify({
                    id: message.id,
                    result: { success: true, delivered }
                }));
            }
            break;
        default:
            ws.send(JSON.stringify({
                id: message.id,
                error: { code: -32601, message: 'Method not found' }
            }));
    }
}
// Error handling
app.use((error, req, res, next) => {
    console.error('API Error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});
// Start server
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';
server.listen(Number(PORT), HOST, () => {
    console.log('🚀 Custom Wallet Connect Backend Started');
    console.log('📡 HTTP API:', `http://${HOST}:${PORT}`);
    console.log('🔌 WebSocket:', `ws://${HOST}:${PORT}`);
    console.log('📊 Health Check:', `http://${HOST}:${PORT}/health`);
    console.log('🏢 Environment:', process.env.NODE_ENV || 'development');
    console.log('');
    console.log('🔗 API Endpoints:');
    console.log('  POST /api/sessions     - Create session');
    console.log('  GET  /api/sessions/:id - Get session');
    console.log('  DELETE /api/sessions/:id - Delete session');
    console.log('  GET  /api/wallets      - List wallets');
    console.log('');
    console.log('🔌 WebSocket URL: ws://localhost:' + PORT + '?apiKey=your-api-key');
    console.log('');
});
// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('📢 SIGTERM received, shutting down gracefully');
    server.close(() => {
        console.log('👋 Server closed');
        process.exit(0);
    });
});
exports.default = app;
