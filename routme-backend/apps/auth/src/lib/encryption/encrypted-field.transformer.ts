import { ValueTransformer } from 'typeorm';
import { FieldEncryptionService } from './field-encryption.service';

/**
 * TypeORM transformer that automatically encrypts/decrypts sensitive fields
 */
export class EncryptedFieldTransformer implements ValueTransformer {
  constructor(private readonly encryptionService: FieldEncryptionService) {}

  /**
   * Encrypt data when saving to database
   */
  to(value: string | null | undefined): string | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    
    return this.encryptionService.encryptFieldForStorage(value);
  }

  /**
   * Decrypt data when loading from database
   */
  from(value: string | null | undefined): string | null {
    if (value === null || value === undefined) {
      return null;
    }
    
    return this.encryptionService.decryptFieldFromStorage(value);
  }
}

/**
 * Factory function to create transformer instances
 */
export function createEncryptedFieldTransformer(encryptionService: FieldEncryptionService): EncryptedFieldTransformer {
  return new EncryptedFieldTransformer(encryptionService);
}

