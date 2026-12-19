import type { Readable } from 'stream';

export interface StorageProvider {
  putObject(storageKey: string, data: Buffer, mimeType: string): Promise<void>;
  getObjectStream(storageKey: string): Promise<Readable>;
  deleteObject(storageKey: string): Promise<void>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
