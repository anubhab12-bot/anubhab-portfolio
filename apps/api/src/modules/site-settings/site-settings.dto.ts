import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import type { AccentTheme, SectionKey } from '@portfolio/shared-types';

const SECTION_KEYS: SectionKey[] = [
  'hero',
  'about',
  'skills',
  'experience',
  'projects',
  'interests',
  'education',
  'certifications',
  'contact',
];

export class SectionConfigInputDto {
  @IsEnum(SECTION_KEYS)
  key!: SectionKey;

  @IsString()
  @MaxLength(60)
  label!: string;

  @IsBoolean()
  visible!: boolean;

  @IsInt()
  sortOrder!: number;
}

export class UpdateSiteSettingsDto {
  @IsString()
  @MaxLength(120)
  siteTitle!: string;

  @IsString()
  @MaxLength(300)
  metaDescription!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  canonicalBaseUrl?: string;

  @IsOptional()
  @IsMongoId()
  ogImageAssetId?: string | null;

  @IsEnum(['cyan', 'blue', 'violet', 'emerald'])
  accentTheme!: AccentTheme;

  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => SectionConfigInputDto)
  sections!: SectionConfigInputDto[];

  @IsString()
  @MaxLength(160)
  footerText!: string;

  @IsBoolean()
  contactFormEnabled!: boolean;
}
