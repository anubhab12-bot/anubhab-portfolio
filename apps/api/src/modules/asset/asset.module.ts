import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { APP_CONFIG, type AppConfig } from '../../platform/config/app-config';
import { AdminAssetsController, PublicAssetsController } from './asset.controller';
import { Asset, AssetSchema } from './asset.schema';
import { AssetService } from './asset.service';
import { CloudinaryStorageAdapter } from './cloudinary-storage.adapter';
import { LocalDiskStorageAdapter } from './local-disk-storage.adapter';
import { STORAGE_PROVIDER } from './storage-provider.port';

@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: Asset.name, schema: AssetSchema }])],
  controllers: [PublicAssetsController, AdminAssetsController],
  providers: [
    AssetService,
    {
      provide: STORAGE_PROVIDER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.storageProvider === 'cloudinary'
          ? new CloudinaryStorageAdapter(config)
          : new LocalDiskStorageAdapter(config),
    },
  ],
  exports: [AssetService],
})
export class AssetModule {}
