import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { DomainError, NotFoundDomainError } from '../../shared-kernel/domain-errors';
import type { StorageProvider } from './storage-provider.port';

const SAFE_STORAGE_KEY = /^[a-f0-9-]{16,80}\.(jpg|png|webp|pdf)$/;
const CLOUDINARY_FOLDER = 'anubhab-portfolio';

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

export function resolveCloudinaryTarget(storageKey: string): {
  resourceType: 'image' | 'raw';
  publicId: string;
  fullPublicId: string;
} {
  if (!SAFE_STORAGE_KEY.test(storageKey)) {
    throw new DomainError('INVALID_STORAGE_KEY', 'Invalid asset storage key.', 400);
  }
  const isPdf = storageKey.endsWith('.pdf');
  const resourceType = isPdf ? 'raw' : 'image';
  // Raw PDFs retain their extension in public_id; images omit extension on Cloudinary.
  const publicId = isPdf ? storageKey : storageKey.replace(/\.[^.]+$/, '');
  return {
    resourceType,
    publicId,
    fullPublicId: `${CLOUDINARY_FOLDER}/${publicId}`,
  };
}

@Injectable()
export class CloudinaryStorageAdapter implements StorageProvider {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.cloudName = config.cloudinary.cloudName;
    this.apiKey = config.cloudinary.apiKey;
    this.apiSecret = config.cloudinary.apiSecret;
  }

  async putObject(storageKey: string, data: Buffer, mimeType: string): Promise<void> {
    const { resourceType, publicId } = resolveCloudinaryTarget(storageKey);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        folder: CLOUDINARY_FOLDER,
        public_id: publicId,
        timestamp,
      },
      this.apiSecret,
    );

    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(data)], { type: mimeType }), storageKey);
    form.append('api_key', this.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', CLOUDINARY_FOLDER);
    form.append('public_id', publicId);
    form.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/upload`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(30_000),
      },
    );

    if (!response.ok) {
      throw new DomainError(
        'STORAGE_UPLOAD_FAILED',
        `Cloud asset upload failed with status ${response.status}.`,
        502,
      );
    }
  }

  async getObjectStream(storageKey: string): Promise<Readable> {
    const { resourceType, fullPublicId } = resolveCloudinaryTarget(storageKey);
    const ext = resourceType === 'image' ? `.${storageKey.split('.').pop()}` : '';
    const url = `https://res.cloudinary.com/${this.cloudName}/${resourceType}/upload/${fullPublicId}${ext}`;

    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (response.status === 404) {
      throw new NotFoundDomainError('Asset file');
    }
    if (!response.ok || !response.body) {
      throw new DomainError(
        'STORAGE_FETCH_FAILED',
        `Unable to retrieve asset from cloud storage (status ${response.status}).`,
        502,
      );
    }

    return Readable.fromWeb(response.body as unknown as WebReadableStream<Uint8Array>);
  }

  async deleteObject(storageKey: string): Promise<void> {
    const { resourceType, fullPublicId } = resolveCloudinaryTarget(storageKey);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        public_id: fullPublicId,
        timestamp,
      },
      this.apiSecret,
    );

    const form = new FormData();
    form.append('public_id', fullPublicId);
    form.append('api_key', this.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/destroy`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (!response.ok) {
      throw new DomainError(
        'STORAGE_DELETE_FAILED',
        `Cloud asset deletion failed with status ${response.status}.`,
        502,
      );
    }
  }
}
