const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

class MetaMaskWebSocketServer {
  constructor(port = 8080) {
    this.port = port;
    this.wss = null;
    this.connections = new Map(); // connectionId -> WebSocket
    this.walletConnections = new Map(); // connectionId -> wallet data
    this.pendingRequests = new Map(); // requestId -> { connectionId, type, data, resolve, reject, timeout }
  }

  start() {
    return new Promise((resolve, reject) => {
      try {
        this.wss = new WebSocket.Server({ port: this.port });

        this.wss.on('connection', (ws, request) => {
          const connectionId = this.generateConnectionId();
          this.connections.set(connectionId, ws);

          console.log(`New connection established: ${connectionId}`);

          // Send connection established message
          this.sendMessage(ws, {
            type: 'CONNECTION_ESTABLISHED',
            connectionId: connectionId,
            timestamp: new Date().toISOString()
          });

          ws.on('message', (message) => {
            this.handleMessage(connectionId, message);
          });

          ws.on('close', () => {
            console.log(`Connection closed: ${connectionId}`);
            this.connections.delete(connectionId);
            this.walletConnections.delete(connectionId);

            // Clean up pending requests for this connection
            for (const [requestId, request] of this.pendingRequests) {
              if (request.connectionId === connectionId) {
                clearTimeout(request.timeout);
                request.reject(new Error('Connection closed'));
                this.pendingRequests.delete(requestId);
              }
            }
          });

          ws.on('error', (error) => {
            console.error(`Connection error for ${connectionId}:`, error);
          });
        });

        this.wss.on('listening', () => {
          console.log(`🚀 MetaMask WebSocket Server started on port ${this.port}`);
          console.log(`📱 Ready to handle MetaMask deep linking requests`);
          resolve();
        });

        this.wss.on('error', (error) => {
          console.error('WebSocket server error:', error);
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  stop() {
    if (this.wss) {
      this.wss.close();
      console.log('MetaMask WebSocket Server stopped');
    }
  }

  generateConnectionId() {
    return `conn_${Date.now()}_${uuidv4().substring(0, 8)}`;
  }

  generateRequestId() {
    return `req_${Date.now()}_${uuidv4().substring(0, 8)}`;
  }

  handleMessage(connectionId, message) {
    try {
      const data = JSON.parse(message.toString());
      console.log(`📨 Received from ${connectionId}:`, data.type);

      switch (data.type) {
        case 'CONNECT_WALLET':
          this.handleConnectWallet(connectionId, data);
          break;
        case 'SIGN_MESSAGE':
          this.handleSignMessage(connectionId, data);
          break;
        case 'SIGN_TRANSACTION':
          this.handleSignTransaction(connectionId, data);
          break;
        case 'SEND_TRANSACTION':
          this.handleSendTransaction(connectionId, data);
          break;
        case 'SIGN_TYPED_DATA':
          this.handleSignTypedData(connectionId, data);
          break;
        case 'GET_ACCOUNTS':
          this.handleGetAccounts(connectionId, data);
          break;
        case 'GET_CHAIN_ID':
          this.handleGetChainId(connectionId, data);
          break;
        case 'SWITCH_CHAIN':
          this.handleSwitchChain(connectionId, data);
          break;
        case 'ADD_CHAIN':
          this.handleAddChain(connectionId, data);
          break;
        case 'GET_BALANCE':
          this.handleGetBalance(connectionId, data);
          break;
        case 'DISCONNECT_WALLET':
          this.handleDisconnectWallet(connectionId, data);
          break;
        case 'METAMASK_CALLBACK':
          this.handleMetaMaskCallback(connectionId, data);
          break;
        default:
          console.log(`Unknown message type: ${data.type}`);
          this.sendError(connectionId, data.id, `Unknown message type: ${data.type}`);
      }
    } catch (error) {
      console.error('Error handling message:', error);
      this.sendError(connectionId, null, 'Invalid message format');
    }
  }

  handleConnectWallet(connectionId, data) {
    const requestId = this.generateRequestId();

    // Generate MetaMask deep link for connection
    const deepLink = this.generateMetaMaskDeepLink('connect', {
      dappId: 'devexpo',
      callback: `ws://localhost:${this.port}/callback/${requestId}`,
      permissions: ['eth_accounts', 'eth_sendTransaction', 'personal_sign']
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'CONNECT_WALLET',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Connection timeout');
      }, 30000) // 30 second timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'CONNECT_WALLET_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated connect deep link for ${connectionId}: ${deepLink}`);
  }

  handleSignMessage(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { message } = data.data;

    // Generate MetaMask deep link for signing
    const deepLink = this.generateMetaMaskDeepLink('sign', {
      dappId: 'devexpo',
      message: message,
      from: walletConnection.address,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'SIGN_MESSAGE',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Signing timeout');
      }, 60000) // 60 second timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'SIGN_MESSAGE_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated sign deep link for ${connectionId}: ${deepLink}`);
  }

  handleSignTransaction(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { transaction } = data.data;

    // Generate MetaMask deep link for transaction signing
    const deepLink = this.generateMetaMaskDeepLink('signTransaction', {
      dappId: 'devexpo',
      transaction: transaction,
      from: walletConnection.address,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'SIGN_TRANSACTION',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Transaction signing timeout');
      }, 120000) // 2 minute timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'SIGN_TRANSACTION_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated sign transaction deep link for ${connectionId}: ${deepLink}`);
  }

  handleSendTransaction(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { transaction } = data.data;

    // Generate MetaMask deep link for sending transaction
    const deepLink = this.generateMetaMaskDeepLink('sendTransaction', {
      dappId: 'devexpo',
      transaction: transaction,
      from: walletConnection.address,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'SEND_TRANSACTION',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Transaction sending timeout');
      }, 120000) // 2 minute timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'SEND_TRANSACTION_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated send transaction deep link for ${connectionId}: ${deepLink}`);
  }

  handleSignTypedData(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { typedData, version = 'V4' } = data.data;

    // Generate MetaMask deep link for typed data signing
    const deepLink = this.generateMetaMaskDeepLink('signTypedData', {
      dappId: 'devexpo',
      typedData: typedData,
      version: version,
      from: walletConnection.address,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'SIGN_TYPED_DATA',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Typed data signing timeout');
      }, 60000) // 60 second timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'SIGN_TYPED_DATA_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated sign typed data deep link for ${connectionId}: ${deepLink}`);
  }

  handleGetAccounts(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    // Return cached accounts
    this.sendMessage(this.connections.get(connectionId), {
      type: 'GET_ACCOUNTS_RESPONSE',
      id: data.id,
      accounts: walletConnection.accounts || [],
      timestamp: new Date().toISOString()
    });
  }

  handleGetChainId(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    // Return cached chain ID
    this.sendMessage(this.connections.get(connectionId), {
      type: 'GET_CHAIN_ID_RESPONSE',
      id: data.id,
      chainId: walletConnection.chainId || '0x1',
      timestamp: new Date().toISOString()
    });
  }

  handleSwitchChain(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { chainId } = data.data;

    // Generate MetaMask deep link for switching chain
    const deepLink = this.generateMetaMaskDeepLink('switchChain', {
      dappId: 'devexpo',
      chainId: chainId,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'SWITCH_CHAIN',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Chain switch timeout');
      }, 30000) // 30 second timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'SWITCH_CHAIN_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated switch chain deep link for ${connectionId}: ${deepLink}`);
  }

  handleAddChain(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    const requestId = this.generateRequestId();
    const { chainData } = data.data;

    // Generate MetaMask deep link for adding chain
    const deepLink = this.generateMetaMaskDeepLink('addChain', {
      dappId: 'devexpo',
      chainData: chainData,
      callback: `ws://localhost:${this.port}/callback/${requestId}`
    });

    // Store pending request
    this.pendingRequests.set(requestId, {
      connectionId,
      type: 'ADD_CHAIN',
      data: data.data,
      resolve: null,
      reject: null,
      timeout: setTimeout(() => {
        this.pendingRequests.delete(requestId);
        this.sendError(connectionId, data.id, 'Add chain timeout');
      }, 30000) // 30 second timeout
    });

    // Send deep link to client
    this.sendMessage(this.connections.get(connectionId), {
      type: 'ADD_CHAIN_RESPONSE',
      id: data.id,
      requestId: requestId,
      deepLink: deepLink,
      timestamp: new Date().toISOString()
    });

    console.log(`🔗 Generated add chain deep link for ${connectionId}: ${deepLink}`);
  }

  handleGetBalance(connectionId, data) {
    const walletConnection = this.walletConnections.get(connectionId);
    if (!walletConnection?.connected) {
      this.sendError(connectionId, data.id, 'Wallet not connected');
      return;
    }

    // In a real implementation, you would query the blockchain
    // For now, return a mock balance
    const balance = '1000000000000000000'; // 1 ETH in wei

    this.sendMessage(this.connections.get(connectionId), {
      type: 'GET_BALANCE_RESPONSE',
      id: data.id,
      balance: balance,
      timestamp: new Date().toISOString()
    });
  }

  handleDisconnectWallet(connectionId, data) {
    this.walletConnections.delete(connectionId);

    this.sendMessage(this.connections.get(connectionId), {
      type: 'DISCONNECT_WALLET_RESPONSE',
      id: data.id,
      success: true,
      timestamp: new Date().toISOString()
    });

    console.log(`👋 Wallet disconnected for ${connectionId}`);
  }

  handleMetaMaskCallback(connectionId, data) {
    const { requestId, result, error } = data.data;

    const pendingRequest = this.pendingRequests.get(requestId);
    if (!pendingRequest) {
      console.log(`No pending request found for ${requestId}`);
      return;
    }

    clearTimeout(pendingRequest.timeout);
    this.pendingRequests.delete(requestId);

    if (error) {
      this.sendError(pendingRequest.connectionId, null, error);
      return;
    }

    // Handle successful callback based on request type
    switch (pendingRequest.type) {
      case 'CONNECT_WALLET':
        this.handleConnectCallback(pendingRequest.connectionId, result);
        break;
      case 'SIGN_MESSAGE':
        this.sendMessage(this.connections.get(pendingRequest.connectionId), {
          type: 'SIGN_MESSAGE_SUCCESS',
          id: pendingRequest.data.id,
          signature: result,
          timestamp: new Date().toISOString()
        });
        break;
      case 'SIGN_TRANSACTION':
      case 'SEND_TRANSACTION':
        this.sendMessage(this.connections.get(pendingRequest.connectionId), {
          type: 'TRANSACTION_SUCCESS',
          id: pendingRequest.data.id,
          txHash: result,
          timestamp: new Date().toISOString()
        });
        break;
      case 'SIGN_TYPED_DATA':
        this.sendMessage(this.connections.get(pendingRequest.connectionId), {
          type: 'SIGN_TYPED_DATA_SUCCESS',
          id: pendingRequest.data.id,
          signature: result,
          timestamp: new Date().toISOString()
        });
        break;
      case 'SWITCH_CHAIN':
        this.sendMessage(this.connections.get(pendingRequest.connectionId), {
          type: 'SWITCH_CHAIN_SUCCESS',
          id: pendingRequest.data.id,
          chainId: result,
          timestamp: new Date().toISOString()
        });
        break;
      case 'ADD_CHAIN':
        this.sendMessage(this.connections.get(pendingRequest.connectionId), {
          type: 'ADD_CHAIN_SUCCESS',
          id: pendingRequest.data.id,
          success: true,
          timestamp: new Date().toISOString()
        });
        break;
    }
  }

  handleConnectCallback(connectionId, result) {
    // Update wallet connection state
    this.walletConnections.set(connectionId, {
      connected: true,
      address: result.address,
      accounts: result.accounts || [result.address],
      chainId: result.chainId || '0x1'
    });

    // Notify client of successful connection
    this.sendMessage(this.connections.get(connectionId), {
      type: 'WALLET_CONNECTED',
      address: result.address,
      accounts: result.accounts || [result.address],
      chainId: result.chainId || '0x1',
      timestamp: new Date().toISOString()
    });

    console.log(`✅ Wallet connected for ${connectionId}: ${result.address}`);
  }

  generateMetaMaskDeepLink(action, params) {
    const baseUrl = 'metamask://';
    const queryParams = new URLSearchParams();

    // Add common parameters
    queryParams.append('dappId', params.dappId);

    switch (action) {
      case 'connect':
        queryParams.append('action', 'connect');
        if (params.permissions) {
          queryParams.append('permissions', JSON.stringify(params.permissions));
        }
        break;

      case 'sign':
        queryParams.append('action', 'sign');
        queryParams.append('message', params.message);
        queryParams.append('from', params.from);
        break;

      case 'signTransaction':
        queryParams.append('action', 'signTransaction');
        queryParams.append('transaction', JSON.stringify(params.transaction));
        queryParams.append('from', params.from);
        break;

      case 'sendTransaction':
        queryParams.append('action', 'sendTransaction');
        queryParams.append('transaction', JSON.stringify(params.transaction));
        queryParams.append('from', params.from);
        break;

      case 'signTypedData':
        queryParams.append('action', 'signTypedData');
        queryParams.append('typedData', JSON.stringify(params.typedData));
        queryParams.append('version', params.version);
        queryParams.append('from', params.from);
        break;

      case 'switchChain':
        queryParams.append('action', 'switchChain');
        queryParams.append('chainId', params.chainId);
        break;

      case 'addChain':
        queryParams.append('action', 'addChain');
        queryParams.append('chainData', JSON.stringify(params.chainData));
        break;
    }

    // Add callback URL
    if (params.callback) {
      queryParams.append('callback', params.callback);
    }

    return `${baseUrl}?${queryParams.toString()}`;
  }

  sendMessage(ws, message) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  sendError(connectionId, requestId, error) {
    const ws = this.connections.get(connectionId);
    this.sendMessage(ws, {
      type: 'ERROR',
      id: requestId,
      error: error,
      timestamp: new Date().toISOString()
    });
  }

  // Get server status
  getStatus() {
    return {
      port: this.port,
      connections: this.connections.size,
      walletConnections: this.walletConnections.size,
      pendingRequests: this.pendingRequests.size,
      uptime: process.uptime()
    };
  }
}

// Start the server
const server = new MetaMaskWebSocketServer(8080);

server.start().catch((error) => {
  console.error('Failed to start MetaMask WebSocket Server:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down MetaMask WebSocket Server...');
  server.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down MetaMask WebSocket Server...');
  server.stop();
  process.exit(0);
});

module.exports = MetaMaskWebSocketServer;