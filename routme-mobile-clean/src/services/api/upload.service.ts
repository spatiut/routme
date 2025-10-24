import { ApiClient } from './client';
import { UploadResponse } from './types';

export interface UploadOptions {
  maxSize?: number;
  allowedTypes?: string[];
  compress?: boolean;
  quality?: number;
}

export class UploadService {
  private static instance: UploadService;
  private readonly client: ApiClient;
  private readonly DEFAULT_MAX_SIZE = 5 * 1024 * 1024; // 5MB
  private readonly DEFAULT_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
  private readonly DEFAULT_QUALITY = 0.8;

  private constructor(client: ApiClient) {
    this.client = client;
  }

  public static getInstance(client: ApiClient): UploadService {
    if (!UploadService.instance) {
      UploadService.instance = new UploadService(client);
    }
    return UploadService.instance;
  }

  public async uploadFile(file: File, options?: UploadOptions): Promise<UploadResponse> {
    await this.validateFile(file, options);

    const formData = new FormData();
    formData.append('file', file);

    if (options?.compress) {
      formData.append('compress', 'true');
      formData.append('quality', String(options.quality || this.DEFAULT_QUALITY));
    }

    const response = await this.client.post<UploadResponse>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  }

  public async uploadImage(image: File, options?: UploadOptions): Promise<UploadResponse> {
    await this.validateImage(image, options);

    const formData = new FormData();
    formData.append('image', image);

    if (options?.compress) {
      formData.append('compress', 'true');
      formData.append('quality', String(options.quality || this.DEFAULT_QUALITY));
    }

    const response = await this.client.post<UploadResponse>('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  }

  public async uploadMultipleFiles(files: File[], options?: UploadOptions): Promise<UploadResponse[]> {
    const uploadPromises = files.map(file => this.uploadFile(file, options));
    return Promise.all(uploadPromises);
  }

  public async uploadMultipleImages(images: File[], options?: UploadOptions): Promise<UploadResponse[]> {
    const uploadPromises = images.map(image => this.uploadImage(image, options));
    return Promise.all(uploadPromises);
  }

  public async deleteFile(key: string): Promise<void> {
    await this.client.delete(`/upload/${key}`);
  }

  public async getUploadUrl(key: string): Promise<string> {
    const response = await this.client.get<{ url: string }>(`/upload/${key}/url`);
    return response.url;
  }

  public async getUploadUrls(keys: string[]): Promise<Record<string, string>> {
    const response = await this.client.post<Record<string, string>>('/upload/urls', { keys });
    return response;
  }

  private async validateFile(file: File, options?: UploadOptions): Promise<void> {
    const maxSize = options?.maxSize || this.DEFAULT_MAX_SIZE;
    const allowedTypes = options?.allowedTypes || this.DEFAULT_ALLOWED_TYPES;

    if (file.size > maxSize) {
      throw new Error(`File size exceeds maximum limit of ${maxSize / 1024 / 1024}MB`);
    }

    if (!allowedTypes.includes(file.type)) {
      throw new Error(`File type ${file.type} is not allowed`);
    }
  }

  private async validateImage(image: File, options?: UploadOptions): Promise<void> {
    const maxSize = options?.maxSize || this.DEFAULT_MAX_SIZE;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    if (image.size > maxSize) {
      throw new Error(`Image size exceeds maximum limit of ${maxSize / 1024 / 1024}MB`);
    }

    if (!allowedTypes.includes(image.type)) {
      throw new Error(`Image type ${image.type} is not allowed`);
    }

    // Additional image validation
    await this.validateImageDimensions(image);
  }

  private async validateImageDimensions(image: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxDimension = 4096; // 4K resolution
        if (img.width > maxDimension || img.height > maxDimension) {
          reject(new Error(`Image dimensions exceed maximum limit of ${maxDimension}x${maxDimension}`));
        }
        resolve();
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = URL.createObjectURL(image);
    });
  }

  public async getUploadStats(): Promise<{
    totalUploads: number;
    totalSize: number;
    averageSize: number;
    mostCommonType: string;
  }> {
    const response = await this.client.get('/upload/stats');
    return response as {
      totalUploads: number;
      totalSize: number;
      averageSize: number;
      mostCommonType: string;
    };
  }
} 