/**
 * ENCRYPTION MANAGER - Handles session security and message encryption
 */
export declare class EncryptionManager {
    private keyPair;
    private sharedSecrets;
    constructor();
    /**
     * Generate X25519 key pair for key exchange
     */
    private generateKeyPair;
    /**
     * Get public key for key exchange
     */
    getPublicKey(): Promise<string>;
    /**
     * Derive shared secret from peer's public key
     */
    deriveSharedSecret(peerPublicKeyHex: string, topic: string): Promise<void>;
    /**
     * Encrypt message using ChaCha20-Poly1305 (simplified version)
     */
    encryptMessage(message: string, topic: string): Promise<string>;
    /**
     * Decrypt message
     */
    decryptMessage(encryptedHex: string, topic: string): Promise<string>;
    /**
     * Generate message authentication code (MAC)
     */
    generateMAC(message: string, topic: string): Promise<string>;
    /**
     * Verify message authentication code
     */
    verifyMAC(message: string, mac: string, topic: string): Promise<boolean>;
    /**
     * Clear shared secret for topic
     */
    clearSharedSecret(topic: string): void;
    /**
     * Generate random topic for session
     */
    generateTopic(): string;
    /**
     * Generate symmetric encryption key
     */
    generateSymKey(): string;
    /**
     * Clear all shared secrets
     */
    clearAllSecrets(): void;
    private arrayBufferToHex;
    private hexToArrayBuffer;
    private stringToArrayBuffer;
    private generateMockPublicKey;
    private simpleEncrypt;
    private simpleDecrypt;
    private simpleHash;
}
//# sourceMappingURL=EncryptionManager.d.ts.map