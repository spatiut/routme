import { Injectable } from '@nestjs/common';
import { Repository, FindOneOptions, FindManyOptions, DeepPartial, ObjectLiteral } from 'typeorm';
import { FieldEncryptionService } from './field-encryption.service';
import { getEncryptedFields } from './encrypted-field.decorator';

@Injectable()
export class EncryptedRepositoryService {
  constructor(private readonly encryptionService: FieldEncryptionService) {}

  /**
   * Encrypt sensitive fields before saving to database
   */
  encryptEntity<T>(entity: DeepPartial<T>, entityClass: new () => T): DeepPartial<T> {
    if (!entity || typeof entity !== 'object') {
      return entity;
    }

    const encryptedFields = getEncryptedFields(entityClass);
    if (encryptedFields.length === 0) {
      return entity;
    }

    const encrypted = { ...entity } as any;

    for (const fieldName of encryptedFields) {
      const fieldValue = (encrypted as any)[fieldName];
      if (fieldValue !== null && fieldValue !== undefined && fieldValue !== '') {
        // Only encrypt if it's a string and not already encrypted
        if (typeof fieldValue === 'string') {
          (encrypted as any)[fieldName] = this.encryptionService.encryptFieldForStorage(fieldValue);
        }
      }
    }

    return encrypted;
  }

  /**
   * Decrypt sensitive fields after loading from database
   */
  decryptEntity<T>(entity: T, entityClass: new () => T): T {
    if (!entity || typeof entity !== 'object') {
      return entity;
    }

    const encryptedFields = getEncryptedFields(entityClass);
    if (encryptedFields.length === 0) {
      return entity;
    }

    const decrypted = { ...entity };

    for (const fieldName of encryptedFields) {
      const fieldValue = (decrypted as any)[fieldName];
      if (fieldValue) {
        try {
          (decrypted as any)[fieldName] = this.encryptionService.decryptFieldFromStorage(fieldValue);
        } catch (error) {
          // If decryption fails, leave the field as is (might be plain text for backward compatibility)
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.warn(`Failed to decrypt field ${fieldName}:`, errorMessage);
        }
      }
    }

    return decrypted;
  }

  /**
   * Encrypt entities in an array
   */
  encryptEntities<T>(entities: DeepPartial<T>[], entityClass: new () => T): DeepPartial<T>[] {
    return entities.map(entity => this.encryptEntity(entity, entityClass));
  }

  /**
   * Decrypt entities in an array
   */
  decryptEntities<T>(entities: T[], entityClass: new () => T): T[] {
    return entities.map(entity => this.decryptEntity(entity, entityClass));
  }

  /**
   * Save with automatic encryption
   */
  async saveWithEncryption<T extends ObjectLiteral>(
    repository: Repository<T>,
    entity: DeepPartial<T>,
    entityClass: new () => T
  ): Promise<T> {
    const encrypted = this.encryptEntity(entity, entityClass);
    const saved = await repository.save(encrypted as any);
    return this.decryptEntity(saved, entityClass);
  }

  /**
   * Find one with automatic decryption
   */
  async findOneWithDecryption<T extends ObjectLiteral>(
    repository: Repository<T>,
    options: FindOneOptions<T>,
    entityClass: new () => T
  ): Promise<T | null> {
    const entity = await repository.findOne(options);
    if (!entity) return null;
    return this.decryptEntity(entity, entityClass);
  }

  /**
   * Find many with automatic decryption
   */
  async findWithDecryption<T extends ObjectLiteral>(
    repository: Repository<T>,
    options?: FindManyOptions<T>,
    entityClass?: new () => T
  ): Promise<T[]> {
    const entities = await repository.find(options);
    if (!entityClass) return entities;
    return this.decryptEntities(entities, entityClass);
  }

  /**
   * Update with automatic encryption
   */
  async updateWithEncryption<T extends ObjectLiteral>(
    repository: Repository<T>,
    criteria: any,
    partialEntity: DeepPartial<T>,
    entityClass: new () => T
  ) {
    const encrypted = this.encryptEntity(partialEntity, entityClass);
    return repository.update(criteria, encrypted as any);
  }
}
