import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AdminSiteSettingsController,
  PublicSiteSettingsController,
} from './site-settings.controller';
import { SiteSettings, SiteSettingsSchema } from './site-settings.schema';
import { SiteSettingsService } from './site-settings.service';

@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: SiteSettings.name, schema: SiteSettingsSchema }])],
  controllers: [PublicSiteSettingsController, AdminSiteSettingsController],
  providers: [SiteSettingsService],
  exports: [SiteSettingsService],
})
export class SiteSettingsModule {}
