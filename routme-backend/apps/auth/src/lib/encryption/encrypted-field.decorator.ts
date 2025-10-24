import 'reflect-metadata';

// Metadata key for encrypted fields
export const ENCRYPTED_FIELDS_KEY = Symbol('encryptedFields');

/**
 * Decorator to mark fields that should be encrypted
 */
export function EncryptedField() {
  return function (target: any, propertyKey: string) {
    // Get existing encrypted fields or initialize empty array
    const existingFields = Reflect.getMetadata(ENCRYPTED_FIELDS_KEY, target.constructor) || [];
    
    // Add this field to the list
    existingFields.push(propertyKey);
    
    // Store updated metadata
    Reflect.defineMetadata(ENCRYPTED_FIELDS_KEY, existingFields, target.constructor);
  };
}

/**
 * Get list of encrypted fields for a class
 */
export function getEncryptedFields(target: any): string[] {
  return Reflect.getMetadata(ENCRYPTED_FIELDS_KEY, target) || [];
}

