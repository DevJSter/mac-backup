# Reown React Native Deeplinking & Storage Implementation

This project demonstrates exactly how **Reown (formerly WalletConnect)** works in React Native, focusing on:

## 🔗 How Reown Handles Deeplinking

### 1. URI Format Processing
Reown processes WalletConnect URIs in this exact format:
```
wc:{topic}@{version}?{parameters}
```

**Components:**
- `topic`: 64-character SHA-256 hash (pub/sub channel identifier)
- `version`: Protocol version (typically "2")
- `symKey`: 256-bit encryption key for secure communication
- `relay-protocol`: Usually "irn" (Iridium Relay Network)
- `methods`: Supported methods array like `[wc_sessionPropose]`

### 2. Deeplink Registration
**iOS (Info.plist):**
```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>reownapp</string>
    </array>
  </dict>
</array>
```

**Android (AndroidManifest.xml):**
```xml
<intent-filter>
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="reownapp" />
</intent-filter>
```

### 3. URL Processing Flow
1. App receives deeplink via `Linking.addEventListener('url', handler)`
2. Reown extracts WalletConnect URI from the deeplink
3. Parses topic, symKey, and relay parameters
4. Establishes WebSocket connection to relay server
5. Subscribes to the topic for encrypted message exchange

## 💾 How Reown Stores Data

### Storage Architecture
Reown uses **AsyncStorage** with specific key patterns:

```typescript
// Recent wallet connections
"@w3m/recent" → Array of WcWallet objects

// Current connector type
"@w3m/connected_connector" → "walletConnect" | "auth" | "coinbase"

// Deeplink preferences
"WALLETCONNECT_DEEPLINK_CHOICE" → {href: string, name: string}

// Wallet branding
"@w3m/connected_wallet_image_url" → string

// Social login state
"@appkit/connected_social" → SocialProvider object
```

### Session Persistence
```typescript
interface StoredSession {
  topic: string;           // SHA-256 hash for relay channel
  symKey: string;          // Encryption key
  expiry: number;          // Unix timestamp
  relay: {
    protocol: "irn";
    data: string;
  };
  metadata: {
    name: string;
    description: string; 
    url: string;
    icons: string[];
  };
}
```

## ⚡ Real-time Connection Flow

### Phase 1: Pairing Establishment
1. dApp generates pairing URI with embedded symmetric key
2. User scans QR code or opens deeplink
3. Wallet extracts pairing parameters
4. Both clients subscribe to relay server using topic
5. Perform X25519 Diffie-Hellman key exchange
6. Establish encrypted communication channel

### Phase 2: Session Proposal  
1. dApp sends `wc_sessionPropose` with blockchain requirements
2. Wallet displays connection request with permissions
3. User approves/rejects connection
4. Wallet responds with `wc_sessionSettle` containing account addresses
5. Session established with 7-day default lifetime

### Phase 3: Message Exchange
1. All messages encrypted with ChaCha20-Poly1305 AEAD cipher
2. Messages route through relay.walletconnect.org
3. Each message includes: IV + public key + MAC + ciphertext
4. WebSocket connection maintains real-time communication

## 🛠 Implementation Details

### Relay Network Communication
- **Server**: `wss://relay.walletconnect.org`
- **Protocol**: WebSocket with topic-based routing
- **Message Caching**: Undelivered payloads cached until TTL expires
- **TTL Values**: 5 minutes for proposals, 24 hours for updates

### Encryption Stack
- **v2.0**: ChaCha20-Poly1305 AEAD cipher
- **Key Derivation**: X25519 ECDH + HKDF
- **Authentication**: Ed25519 for client auth
- **Topic Generation**: SHA-256(symmetric_key)

### Background/Foreground Handling
```typescript
AppState.addEventListener('change', (nextAppState) => {
  if (nextAppState === 'background') {
    // Reown pauses WebSocket connections
    // Persists state to AsyncStorage
  } else if (nextAppState === 'active') {
    // Reown reconnects WebSocket
    // Syncs missed messages from relay
    // Restores UI state from storage
  }
});
```

## 📱 Platform-Specific Behavior

### iOS Considerations
- WebSocket connections pause when app backgrounds in Safari
- Universal Links preferred over custom schemes for security
- Keychain used for sensitive key storage
- App Store review requires explanation of clipboard usage

### Android Considerations  
- Intent filters can conflict between apps
- PackageManager checks for installed wallets
- KeyStore provides hardware-backed key storage
- Deep link verification via App Links

## 🔐 Security Features

### End-to-End Encryption
- Relay servers cannot decrypt message contents
- X25519 key exchange prevents man-in-the-middle attacks
- Message authentication codes detect tampering
- Keys derived using cryptographically secure methods

### Session Management
- 7-day session expiry with automatic cleanup
- Explicit session termination with reason codes
- Replay attack prevention through timestamps
- Secure key erasure when sessions end

## 🚀 Getting Started

1. **Install dependencies:**
```bash
yarn add @reown/appkit-wagmi-react-native wagmi viem @tanstack/react-query
yarn add @react-native-async-storage/async-storage react-native-get-random-values
```

2. **Get Project ID:**
- Visit [dashboard.reown.com](https://dashboard.reown.com)
- Create new project
- Copy Project ID

3. **Configure platforms:**
- Add URL schemes to Info.plist (iOS)  
- Add intent filters to AndroidManifest.xml (Android)

4. **Initialize AppKit:**
```typescript
import "@walletconnect/react-native-compat";
import { createAppKit, defaultWagmiConfig } from "@reown/appkit-wagmi-react-native";

createAppKit({
  projectId: "YOUR_PROJECT_ID",
  wagmiConfig,
  defaultChain: mainnet,
});
```

This implementation provides a complete understanding of Reown's internal architecture and how it handles wallet connections, deeplinking, and data persistence in React Native applications.