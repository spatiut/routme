import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FieldEncryptionService } from './field-encryption.service';
import { getEncryptedFields } from './encrypted-field.decorator';

@Injectable()
export class EncryptionInterceptor implements NestInterceptor {
  constructor(private readonly encryptionService: FieldEncryptionService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        return this.decryptData(data);
      }),
    );
  }

  /**
   * Recursively decrypt data coming from the database
   */
  private decryptData(data: any): any {
    if (!data) return data;

    // Handle arrays
    if (Array.isArray(data)) {
      return data.map((item) => this.decryptData(item));
    }

    // Handle objects
    if (typeof data === 'object' && data.constructor === Object) {
      const decrypted = { ...data };
      for (const [key, value] of Object.entries(decrypted)) {
        decrypted[key] = this.decryptData(value);
      }
      return decrypted;
    }

    // Handle entity objects
    if (data && typeof data === 'object' && data.constructor) {
      const encryptedFields = getEncryptedFields(data.constructor);
      
      if (encryptedFields.length > 0) {
        const decrypted = { ...data };
        
        for (const fieldName of encryptedFields) {
          const fieldValue = decrypted[fieldName];
          if (fieldValue) {
            try {
              // Try to decrypt the field
              decrypted[fieldName] = this.encryptionService.decryptFieldFromStorage(fieldValue);
            } catch (error) {
              // If decryption fails, leave the field as is (might be plain text)
              const errorMessage = error instanceof Error ? error.message : String(error);
              console.warn(`Failed to decrypt field ${fieldName}:`, errorMessage);
            }
          }
        }
        
        return decrypted;
      }
    }

    return data;
  }
}
