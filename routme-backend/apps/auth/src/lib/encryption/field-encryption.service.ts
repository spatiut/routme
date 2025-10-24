import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

export interface EncryptedField {
  encrypted: string;
  iv: string;
  authTag: string;
  version: string;
}

@Injectable()
export class FieldEncryptionService {
  private readonly logger = new Logger(FieldEncryptionService.name);
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32; // 256 bits
  private readonly ivLength = 16; // 128 bits
  private readonly version = '1.0';

  constructor(private readonly configService: ConfigService) {}

  /**
   * Get the encryption key from environment or generate a secure one
   */
  private getEncryptionKey(): Buffer {
    const envKey = this.configService.get<string>('FIELD_ENCRYPTION_KEY');
    
    if (envKey) {
      // Use environment key if provided
      const keyBuffer = Buffer.from(envKey, 'base64');
      if (keyBuffer.length === this.keyLength) {
        return keyBuffer;
      }
      this.logger.warn('Invalid FIELD_ENCRYPTION_KEY length, generating new key');
    }

    // Generate a new key if none provided or invalid
    const newKey = randomBytes(this.keyLength);
    this.logger.warn(`Generated new encryption key. Set FIELD_ENCRYPTION_KEY=${newKey.toString('base64')} in your environment`);
    
    return newKey;
  }

  /**
   * Encrypt a sensitive field value
   */
  encryptField(value: string | null | undefined): EncryptedField | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    try {
      const key = this.getEncryptionKey();
      const iv = randomBytes(this.ivLength);
      const cipher = createCipheriv(this.algorithm, key, iv);
      
      let encrypted = cipher.update(value, 'utf8', 'base64');
      encrypted += cipher.final('base64');
      
      const authTag = (cipher as any).getAuthTag();

      return {
        encrypted,
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        version: this.version,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to encrypt field: ${errorMessage}`);
      throw new Error(`Encryption failed: ${errorMessage}`);
    }
  }

  /**
   * Decrypt a sensitive field value
   */
  decryptField(encryptedField: EncryptedField | null | undefined): string | null {
    if (!encryptedField || !encryptedField.encrypted) {
      return null;
    }

    try {
      const key = this.getEncryptionKey();
      const iv = Buffer.from(encryptedField.iv, 'base64');
      const authTag = Buffer.from(encryptedField.authTag, 'base64');
      
      const decipher = createDecipheriv(this.algorithm, key, iv);
      (decipher as any).setAuthTag(authTag);
      
      let decrypted = decipher.update(encryptedField.encrypted, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to decrypt field: ${errorMessage}`);
      // Return null instead of throwing to handle corrupted data gracefully
      return null;
    }
  }

  /**
   * Check if a field is encrypted
   */
  isEncrypted(value: any): boolean {
    return value && 
           typeof value === 'object' && 
           'encrypted' in value && 
           'iv' in value && 
           'authTag' in value;
  }

  /**
   * Get the encrypted value as a JSON string for database storage
   */
  encryptFieldForStorage(value: string | null | undefined): string | null {
    const encrypted = this.encryptField(value);
    return encrypted ? JSON.stringify(encrypted) : null;
  }

  /**
   * Decrypt a field from database storage
   */
  decryptFieldFromStorage(storedValue: string | null | undefined): string | null {
    if (!storedValue) return null;
    
    try {
      const encryptedField = JSON.parse(storedValue) as EncryptedField;
      return this.decryptField(encryptedField);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed to parse encrypted field from storage: ${errorMessage}`);
      // If parsing fails, assume it's plain text (legacy data)
      return storedValue;
    }
  }

  /**
   * Migrate existing plain text data to encrypted format
   */
  migrateFieldToEncrypted(plainTextValue: string | null | undefined): string | null {
    if (!plainTextValue) return null;
    
    // Check if already encrypted
    if (this.isEncrypted(plainTextValue)) {
      return plainTextValue;
    }
    
    // Encrypt plain text value
    return this.encryptFieldForStorage(plainTextValue);
  }

  /**
   * Generate a secure encryption key for environment configuration
   */
  generateSecureKey(): string {
    return randomBytes(this.keyLength).toString('base64');
  }
}
