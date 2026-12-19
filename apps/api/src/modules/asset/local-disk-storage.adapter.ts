import { Inject, Injectable } from '@nestjs/common';
import { createReadStream } from 'fs';
import { access, mkdir, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import type { Readable } from 'stream';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { DomainError, NotFoundDomainError } from '../../shared-kernel/domain-errors';
import type { StorageProvider } from './storage-provider.port';

const SAFE_STORAGE_KEY = /^[a-f0-9-]{16,80}\.(jpg|png|webp|pdf)$/;

@Injectable()
export class LocalDiskStorageAdapter implements StorageProvider {
  private readonly rootDir: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.rootDir = path.resolve(config.localStorageRoot);
  }

  private resolveSafePath(storageKey: string): string {
    if (!SAFE_STORAGE_KEY.test(storageKey)) {
      throw new DomainError('INVALID_STORAGE_KEY', 'Invalid asset storage key.', 400);
    }
    const target = path.resolve(this.rootDir, storageKey);
    if (!target.startsWith(`${this.rootDir}${path.sep}`)) {
      throw new DomainError('PATH_TRAVERSAL_BLOCKED', 'Invalid storage path.', 400);
    }
    return target;
  }

  async putObject(storageKey: string, data: Buffer, _mimeType: string): Promise<void> {
    const target = this.resolveSafePath(storageKey);
    await mkdir(this.rootDir, { recursive: true });
    await writeFile(target, data, { flag: 'wx', mode: 0o600 });
  }

  async getObjectStream(storageKey: string): Promise<Readable> {
    const target = this.resolveSafePath(storageKey);
    try {
      await access(target);
    } catch {
      throw new NotFoundDomainError('Asset file');
    }
    return createReadStream(target);
  }

  async deleteObject(storageKey: string): Promise<void> {
    const target = this.resolveSafePath(storageKey);
    try {
      await unlink(target);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw err;
      }
    }
  }
}
