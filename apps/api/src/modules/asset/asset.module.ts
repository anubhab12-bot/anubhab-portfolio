import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminAssetsController, PublicAssetsController } from './asset.controller';
import { Asset, AssetSchema } from './asset.schema';
import { AssetService } from './asset.service';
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
      useClass: LocalDiskStorageAdapter,
    },
  ],
  exports: [AssetService],
})
export class AssetModule {}
