import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { PublicSiteSettingsDto } from '@portfolio/shared-types';
import { AssetService, toPublicAssetSummary } from '../asset/asset.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UpdateSiteSettingsDto } from './site-settings.dto';
import { DEFAULT_SECTIONS, SiteSettings, SiteSettingsDocument } from './site-settings.schema';

@Injectable()
export class SiteSettingsService {
  constructor(
    @InjectModel(SiteSettings.name)
    private readonly settingsModel: Model<SiteSettingsDocument>,
    private readonly assetService: AssetService,
    private readonly auditLog: AuditLogService,
  ) {}

  async getPublic(): Promise<PublicSiteSettingsDto> {
    const doc = await this.settingsModel.findOne({ singletonKey: 'primary' }).exec();
    if (!doc) {
      return {
        siteTitle: 'Anubhab Nandi — Portfolio',
        metaDescription: 'Personal developer portfolio and engineering showcase.',
        canonicalBaseUrl: null,
        ogImage: null,
        accentTheme: 'cyan',
        sections: DEFAULT_SECTIONS,
        footerText: '© Anubhab Nandi',
        contactFormEnabled: false,
      };
    }

    const assetMap = await this.assetService.findByIdMap([doc.ogImageAssetId]);
    const ogImage = doc.ogImageAssetId
      ? toPublicAssetSummary(assetMap.get(String(doc.ogImageAssetId)) ?? null)
      : null;

    return {
      siteTitle: doc.siteTitle,
      metaDescription: doc.metaDescription,
      canonicalBaseUrl: doc.canonicalBaseUrl || null,
      ogImage,
      accentTheme: doc.accentTheme,
      sections: [...doc.sections].sort((a, b) => a.sortOrder - b.sortOrder),
      footerText: doc.footerText,
      contactFormEnabled: doc.contactFormEnabled,
    };
  }

  async isContactFormEnabled(): Promise<boolean> {
    const doc = await this.settingsModel
      .findOne({ singletonKey: 'primary' })
      .select('contactFormEnabled')
      .lean();
    return Boolean(doc?.contactFormEnabled);
  }

  async getAdmin() {
    const doc = await this.settingsModel.findOne({ singletonKey: 'primary' }).exec();
    if (!doc) {
      return {
        siteTitle: 'Anubhab Nandi — Portfolio',
        metaDescription: 'Personal developer portfolio and engineering showcase.',
        canonicalBaseUrl: '',
        ogImageAssetId: null,
        accentTheme: 'cyan' as const,
        sections: DEFAULT_SECTIONS,
        footerText: '© Anubhab Nandi',
        contactFormEnabled: false,
        updatedAt: new Date().toISOString(),
      };
    }
    return this.toAdminDto(doc);
  }

  async update(dto: UpdateSiteSettingsDto, actorId: string, correlationId?: string, ip?: string) {
    const sortedSections = dto.sections
      .map((section, idx) => ({
        key: section.key,
        label: section.label.trim(),
        visible: Boolean(section.visible),
        sortOrder: Number.isFinite(section.sortOrder) ? section.sortOrder : idx,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const doc = await this.settingsModel
      .findOneAndUpdate(
        { singletonKey: 'primary' },
        {
          $set: {
            singletonKey: 'primary',
            siteTitle: dto.siteTitle.trim(),
            metaDescription: dto.metaDescription.trim(),
            canonicalBaseUrl: (dto.canonicalBaseUrl ?? '').trim().replace(/\/+$/, ''),
            ogImageAssetId: dto.ogImageAssetId ? new Types.ObjectId(dto.ogImageAssetId) : null,
            accentTheme: dto.accentTheme,
            sections: sortedSections,
            footerText: dto.footerText.trim(),
            contactFormEnabled: Boolean(dto.contactFormEnabled),
          },
        },
        { upsert: true, new: true },
      )
      .exec();

    await this.auditLog.record({
      actorId,
      action: 'SITE_SETTINGS_UPDATED',
      entityType: 'siteSettings',
      entityId: String(doc._id),
      summary: `Updated site settings (accent=${doc.accentTheme}, contactForm=${doc.contactFormEnabled}).`,
      correlationId,
      ip,
    });

    return this.toAdminDto(doc);
  }

  private toAdminDto(doc: SiteSettingsDocument) {
    return {
      siteTitle: doc.siteTitle,
      metaDescription: doc.metaDescription,
      canonicalBaseUrl: doc.canonicalBaseUrl,
      ogImageAssetId: doc.ogImageAssetId ? String(doc.ogImageAssetId) : null,
      accentTheme: doc.accentTheme,
      sections: [...doc.sections].sort((a, b) => a.sortOrder - b.sortOrder),
      footerText: doc.footerText,
      contactFormEnabled: doc.contactFormEnabled,
      updatedAt: doc.updatedAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}
