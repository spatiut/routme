#!/usr/bin/env node

/**
 * Generate a secure encryption key for field-level encryption
 * Run: npx ts-node apps/auth/src/lib/encryption/generate-key.ts
 */

import { randomBytes } from 'crypto';

function generateEncryptionKey(): string {
  const key = randomBytes(32); // 256-bit key
  return key.toString('base64');
}

const key = generateEncryptionKey();

console.log('\n🔐 FIELD ENCRYPTION KEY GENERATED');
console.log('==================================');
console.log(`Add this to your .env file:`);
console.log(`\nFIELD_ENCRYPTION_KEY=${key}`);
console.log('\n⚠️  IMPORTANT SECURITY NOTES:');
console.log('1. Keep this key SECURE and BACKED UP');
console.log('2. Never commit this key to version control');
console.log('3. Use different keys for different environments');
console.log('4. If you lose this key, encrypted data cannot be recovered');
console.log('5. Rotate this key periodically for enhanced security');
console.log('\n✅ Key length: 32 bytes (256-bit AES encryption)');
console.log(`✅ Key format: Base64-encoded`);

