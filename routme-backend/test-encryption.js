const crypto = require('crypto');

class EncryptionUtil {
  static ALGORITHM = 'aes-256-gcm';
  static IV_LENGTH = 16;
  static KEY_LENGTH = 32;

  static encrypt(data, key) {
    if (key.length !== this.KEY_LENGTH) {
      throw new Error(`Encryption key must be ${this.KEY_LENGTH} bytes`);
    }

    const iv = crypto.randomBytes(this.IV_LENGTH);
    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    
    let encrypted = cipher.update(data, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    
    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
    };
  }

  static decrypt(encryptedData, key) {
    if (key.length !== this.KEY_LENGTH) {
      throw new Error(`Decryption key must be ${this.KEY_LENGTH} bytes`);
    }

    const iv = Buffer.from(encryptedData.iv, 'base64');
    const authTag = Buffer.from(encryptedData.authTag, 'base64');
    
    const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedData.encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  static deriveKeyFromPassword(password, salt) {
    if (!salt) {
      salt = crypto.randomBytes(16);
    }
    
    const key = crypto.pbkdf2Sync(password, salt, 100000, this.KEY_LENGTH, 'sha256');
    
    return { key, salt };
  }
}

// Test the encryption system
function testEncryption() {
  console.log('🔐 Testing Chat Encryption System\n');

  // Sample conversation data
  const sampleMessages = [
    {
      id: 'msg-1',
      senderId: 'user-123',
      text: 'Hello, is the car available for this weekend?',
      type: 'text',
      createdAt: new Date('2024-01-15T10:30:00Z'),
      isRead: false,
    },
    {
      id: 'msg-2',
      senderId: 'user-456',
      text: 'Yes, it is available. What dates do you need it?',
      type: 'text',
      createdAt: new Date('2024-01-15T10:32:00Z'),
      isRead: true,
    },
    {
      id: 'msg-3',
      senderId: 'user-123',
      text: 'Saturday morning to Sunday evening please.',
      type: 'text',
      createdAt: new Date('2024-01-15T10:35:00Z'),
      isRead: false,
    },
  ];

  console.log('📱 Original Messages:');
  console.log(JSON.stringify(sampleMessages, null, 2));
  console.log('');

  // Step 1: JSON serialization
  const originalJson = JSON.stringify(sampleMessages);
  const originalSize = Buffer.byteLength(originalJson, 'utf8');
  console.log(`📏 Original size: ${originalSize} bytes`);

  // Step 2: Compression (base64)
  const compressedData = Buffer.from(originalJson).toString('base64');
  const compressedSize = Buffer.byteLength(compressedData, 'utf8');
  console.log(`📦 Compressed size: ${compressedSize} bytes (${((compressedSize/originalSize - 1) * 100).toFixed(1)}% change)`);

  // Step 3: Encryption
  const conversationId = 'conv-uuid-12345';
  const conversationSecret = 'super-secret-encryption-key-for-production';
  
  const { key, salt } = EncryptionUtil.deriveKeyFromPassword(
    `${conversationSecret}-${conversationId}`,
    undefined
  );

  console.log(`🔑 Generated key: ${key.toString('hex').substring(0, 16)}...`);
  console.log(`🧂 Salt: ${salt.toString('base64')}`);

  const encryptedResult = EncryptionUtil.encrypt(compressedData, key);
  const encryptedSize = Buffer.byteLength(encryptedResult.encrypted, 'utf8');
  
  console.log(`🔐 Encrypted size: ${encryptedSize} bytes`);
  console.log(`🔐 IV: ${encryptedResult.iv}`);
  console.log(`🔐 Auth Tag: ${encryptedResult.authTag}`);
  console.log(`🔐 Encrypted data: ${encryptedResult.encrypted.substring(0, 50)}...`);
  console.log('');

  // Simulate database storage
  const storedData = {
    originalMessageCount: sampleMessages.length,
    compressedSize: encryptedSize,
    compressionDate: new Date(),
    messagesArchive: encryptedResult.encrypted,
    isEncrypted: true,
    encryptionMetadata: {
      iv: encryptedResult.iv,
      authTag: encryptedResult.authTag,
      saltForKeyDerivation: salt.toString('base64'),
      encryptionDate: new Date(),
      algorithm: 'aes-256-gcm',
    },
  };

  console.log('💾 Stored in database:');
  console.log(JSON.stringify({
    ...storedData,
    messagesArchive: storedData.messagesArchive.substring(0, 20) + '...',
  }, null, 2));
  console.log('');

  // Step 4: Decryption (Admin access)
  console.log('🔓 Admin Decryption Process:');
  
  try {
    // Recreate key using same password and stored salt
    const storedSalt = Buffer.from(storedData.encryptionMetadata.saltForKeyDerivation, 'base64');
    const { key: decryptionKey } = EncryptionUtil.deriveKeyFromPassword(
      `${conversationSecret}-${conversationId}`,
      storedSalt
    );

    console.log(`🔑 Recreated key: ${decryptionKey.toString('hex').substring(0, 16)}...`);

    // Decrypt the data
    const encryptedDataForDecryption = {
      encrypted: storedData.messagesArchive,
      iv: storedData.encryptionMetadata.iv,
      authTag: storedData.encryptionMetadata.authTag,
    };

    const decryptedCompressed = EncryptionUtil.decrypt(encryptedDataForDecryption, decryptionKey);
    
    // Decompress
    const decompressedJson = Buffer.from(decryptedCompressed, 'base64').toString('utf8');
    const decryptedMessages = JSON.parse(decompressedJson);

    console.log('✅ Decryption successful!');
    console.log('📱 Decrypted Messages:');
    console.log(JSON.stringify(decryptedMessages, null, 2));

    // Verify integrity
    const isIntegrityValid = JSON.stringify(decryptedMessages) === JSON.stringify(sampleMessages);
    console.log(`🔍 Data integrity: ${isIntegrityValid ? '✅ Valid' : '❌ Corrupted'}`);

  } catch (error) {
    console.error('❌ Decryption failed:', error.message);
  }

  console.log('\n🎉 Encryption system test completed!');
}

// Run the test
testEncryption(); 