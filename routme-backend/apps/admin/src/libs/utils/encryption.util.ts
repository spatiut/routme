import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

export class EncryptionUtil {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 16; // 128 bits
  private static readonly KEY_LENGTH = 32; // 256 bits

  /**
   * Encrypts data using AES-256-GCM
   * @param data - The data to encrypt (string)
   * @param key - The encryption key (32 bytes)
   * @returns Encrypted data with IV and auth tag
   */
  static encrypt(data: string, key: Buffer): {
    encrypted: string;
    iv: string;
    authTag: string;
  } {
    if (key.length !== this.KEY_LENGTH) {
      throw new Error(`Encryption key must be ${this.KEY_LENGTH} bytes`);
    }

    const iv = randomBytes(this.IV_LENGTH);
    const cipher = createCipheriv(this.ALGORITHM, key, iv);
    
    let encrypted = cipher.update(data, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    
    const authTag = (cipher as any).getAuthTag();

    return {
      encrypted,
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
    };
  }

  /**
   * Decrypts data using AES-256-GCM
   * @param encryptedData - The encrypted data object
   * @param key - The decryption key (32 bytes)
   * @returns Decrypted data
   */
  static decrypt(
    encryptedData: {
      encrypted: string;
      iv: string;
      authTag: string;
    },
    key: Buffer
  ): string {
    if (key.length !== this.KEY_LENGTH) {
      throw new Error(`Decryption key must be ${this.KEY_LENGTH} bytes`);
    }

    const iv = Buffer.from(encryptedData.iv, 'base64');
    const authTag = Buffer.from(encryptedData.authTag, 'base64');
    
    const decipher = createDecipheriv(this.ALGORITHM, key, iv);
    (decipher as any).setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedData.encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  /**
   * Generates a new encryption key
   * @returns A 32-byte key for AES-256
   */
  static generateKey(): Buffer {
    return randomBytes(this.KEY_LENGTH);
  }

  /**
   * Derives a key from a password using PBKDF2
   * @param password - The password to derive from
   * @param salt - Salt for key derivation (if not provided, generates new one)
   * @returns Key and salt
   */
  static deriveKeyFromPassword(
    password: string,
    salt?: Buffer
  ): { key: Buffer; salt: Buffer } {
    const crypto = require('crypto');
    
    if (!salt) {
      salt = randomBytes(16);
    }
    
    const key = crypto.pbkdf2Sync(password, salt, 100000, this.KEY_LENGTH, 'sha256');
    
    return { key, salt };
  }
} 