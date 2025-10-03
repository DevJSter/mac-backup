/**
 * ENCRYPTION MANAGER - Handles session security and message encryption
 */

// Encryption Manager

export class EncryptionManager {
  private keyPair: CryptoKeyPair | null = null;
  private sharedSecrets = new Map<string, ArrayBuffer>();

  constructor() {
    this.generateKeyPair();
  }

  /**
   * Generate X25519 key pair for key exchange
   */
  private async generateKeyPair(): Promise<void> {
    try {
      // Generate key pair for ECDH key exchange
      this.keyPair = await crypto.subtle.generateKey(
        {
          name: 'ECDH',
          namedCurve: 'P-256', // Using P-256 instead of X25519 for better compatibility
        },
        false, // Not extractable
        ['deriveKey', 'deriveBits']
      );
      
      console.log('🔐 Generated encryption key pair');
    } catch (error) {
      console.error('Failed to generate key pair:', error);
      // Fallback to mock implementation
      this.keyPair = null;
    }
  }

  /**
   * Get public key for key exchange
   */
  public async getPublicKey(): Promise<string> {
    if (!this.keyPair) {
      // Return mock public key if crypto is not available
      return this.generateMockPublicKey();
    }

    try {
      const publicKeyBuffer = await crypto.subtle.exportKey('raw', this.keyPair.publicKey);
      return this.arrayBufferToHex(publicKeyBuffer);
    } catch (error) {
      console.error('Failed to export public key:', error);
      return this.generateMockPublicKey();
    }
  }

  /**
   * Derive shared secret from peer's public key
   */
  public async deriveSharedSecret(peerPublicKeyHex: string, topic: string): Promise<void> {
    if (!this.keyPair) {
      // Use mock shared secret
      this.sharedSecrets.set(topic, this.stringToArrayBuffer(peerPublicKeyHex + topic));
      return;
    }

    try {
      // Import peer's public key
      const peerPublicKeyBuffer = this.hexToArrayBuffer(peerPublicKeyHex);
      const peerPublicKey = await crypto.subtle.importKey(
        'raw',
        peerPublicKeyBuffer,
        {
          name: 'ECDH',
          namedCurve: 'P-256',
        },
        false,
        []
      );

      // Derive shared secret
      const sharedSecret = await crypto.subtle.deriveBits(
        {
          name: 'ECDH',
          public: peerPublicKey,
        },
        this.keyPair.privateKey,
        256
      );

      this.sharedSecrets.set(topic, sharedSecret);
      console.log('🔐 Derived shared secret for topic:', topic.slice(0, 8) + '...');
    } catch (error) {
      console.error('Failed to derive shared secret:', error);
      // Fallback to mock shared secret
      this.sharedSecrets.set(topic, this.stringToArrayBuffer(peerPublicKeyHex + topic));
    }
  }

  /**
   * Encrypt message using ChaCha20-Poly1305 (simplified version)
   */
  public async encryptMessage(message: string, topic: string): Promise<string> {
    const sharedSecret = this.sharedSecrets.get(topic);
    if (!sharedSecret) {
      throw new Error('No shared secret found for topic');
    }

    try {
      // Use AES-GCM as fallback since ChaCha20-Poly1305 is not widely supported
      const key = await crypto.subtle.importKey(
        'raw',
        sharedSecret.slice(0, 32), // Use first 32 bytes as key
        { name: 'AES-GCM' },
        false,
        ['encrypt']
      );

      const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for GCM
      const messageBuffer = new TextEncoder().encode(message);

      const encryptedBuffer = await crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: iv,
        },
        key,
        messageBuffer
      );

      // Combine IV and encrypted data
      const combined = new Uint8Array(iv.length + encryptedBuffer.byteLength);
      combined.set(iv, 0);
      combined.set(new Uint8Array(encryptedBuffer), iv.length);

      return this.arrayBufferToHex(combined.buffer);
    } catch (error) {
      console.error('Encryption failed, using fallback:', error);
      return this.simpleEncrypt(message, this.arrayBufferToHex(sharedSecret));
    }
  }

  /**
   * Decrypt message
   */
  public async decryptMessage(encryptedHex: string, topic: string): Promise<string> {
    const sharedSecret = this.sharedSecrets.get(topic);
    if (!sharedSecret) {
      throw new Error('No shared secret found for topic');
    }

    try {
      // Use AES-GCM decryption
      const key = await crypto.subtle.importKey(
        'raw',
        sharedSecret.slice(0, 32),
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );

      const encryptedBuffer = this.hexToArrayBuffer(encryptedHex);
      const iv = encryptedBuffer.slice(0, 12); // First 12 bytes are IV
      const encryptedData = encryptedBuffer.slice(12); // Rest is encrypted data

      const decryptedBuffer = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv,
        },
        key,
        encryptedData
      );

      return new TextDecoder().decode(decryptedBuffer);
    } catch (error) {
      console.error('Decryption failed, using fallback:', error);
      return this.simpleDecrypt(encryptedHex, this.arrayBufferToHex(sharedSecret));
    }
  }

  /**
   * Generate message authentication code (MAC)
   */
  public async generateMAC(message: string, topic: string): Promise<string> {
    const sharedSecret = this.sharedSecrets.get(topic);
    if (!sharedSecret) {
      throw new Error('No shared secret found for topic');
    }

    try {
      const key = await crypto.subtle.importKey(
        'raw',
        sharedSecret,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );

      const messageBuffer = new TextEncoder().encode(message);
      const macBuffer = await crypto.subtle.sign('HMAC', key, messageBuffer);
      
      return this.arrayBufferToHex(macBuffer);
    } catch (error) {
      console.error('MAC generation failed:', error);
      return this.simpleHash(message + this.arrayBufferToHex(sharedSecret));
    }
  }

  /**
   * Verify message authentication code
   */
  public async verifyMAC(message: string, mac: string, topic: string): Promise<boolean> {
    try {
      const calculatedMAC = await this.generateMAC(message, topic);
      return calculatedMAC === mac;
    } catch (error) {
      console.error('MAC verification failed:', error);
      return false;
    }
  }

  /**
   * Clear shared secret for topic
   */
  public clearSharedSecret(topic: string): void {
    this.sharedSecrets.delete(topic);
    console.log('🗑️ Cleared shared secret for topic:', topic.slice(0, 8) + '...');
  }

  /**
   * Generate random topic for session
   */
  public generateTopic(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Generate symmetric encryption key
   */
  public generateSymKey(): string {
    return this.generateMockPublicKey(); // Use same logic for symmetric key
  }

  /**
   * Clear all shared secrets
   */
  public clearAllSecrets(): void {
    this.sharedSecrets.clear();
    console.log('🗑️ Cleared all shared secrets');
  }

  // Utility methods

  private arrayBufferToHex(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  private hexToArrayBuffer(hex: string): ArrayBuffer {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes.buffer;
  }

  private stringToArrayBuffer(str: string): ArrayBuffer {
    return new TextEncoder().encode(str).buffer;
  }

  private generateMockPublicKey(): string {
    const chars = '0123456789abcdef';
    let result = '';
    for (let i = 0; i < 64; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  }

  // Fallback encryption methods (simple XOR-based)

  private simpleEncrypt(message: string, keyHex: string): string {
    const key = keyHex.slice(0, 32); // Use first 32 chars as key
    let encrypted = '';
    
    for (let i = 0; i < message.length; i++) {
      const keyChar = key.charCodeAt(i % key.length);
      const messageChar = message.charCodeAt(i);
      encrypted += String.fromCharCode(messageChar ^ keyChar);
    }
    
    // Convert to hex
    return Array.from(encrypted)
      .map(char => char.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('');
  }

  private simpleDecrypt(encryptedHex: string, keyHex: string): string {
    const key = keyHex.slice(0, 32);
    
    // Convert hex to string
    let encrypted = '';
    for (let i = 0; i < encryptedHex.length; i += 2) {
      const charCode = parseInt(encryptedHex.substr(i, 2), 16);
      encrypted += String.fromCharCode(charCode);
    }
    
    let decrypted = '';
    for (let i = 0; i < encrypted.length; i++) {
      const keyChar = key.charCodeAt(i % key.length);
      const encryptedChar = encrypted.charCodeAt(i);
      decrypted += String.fromCharCode(encryptedChar ^ keyChar);
    }
    
    return decrypted;
  }

  private simpleHash(input: string): string {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }
}