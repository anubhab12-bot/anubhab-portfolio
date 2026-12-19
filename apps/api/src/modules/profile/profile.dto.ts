import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class SocialLinkInputDto {
  @IsString()
  @MaxLength(40)
  platform!: string;

  @IsString()
  @MaxLength(80)
  label!: string;

  @IsString()
  @MaxLength(300)
  url!: string;

  @IsBoolean()
  isPublic!: boolean;

  @IsInt()
  sortOrder!: number;
}

export class EngineeringInterestInputDto {
  @IsString()
  @MaxLength(100)
  title!: string;

  @IsString()
  @MaxLength(600)
  description!: string;

  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags!: string[];

  @IsBoolean()
  isPublic!: boolean;
}

export class UpdateProfileDto {
  @IsString()
  @MaxLength(120)
  fullName!: string;

  @IsString()
  @MaxLength(80)
  displayName!: string;

  @IsString()
  @MaxLength(180)
  headline!: string;

  @IsString()
  @MaxLength(4000)
  professionalSummary!: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  location?: string;

  @IsBoolean()
  locationPublic!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  email?: string;

  @IsBoolean()
  emailPublic!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsBoolean()
  phonePublic!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  availabilityText?: string;

  @IsBoolean()
  availabilityPublic!: boolean;

  @IsOptional()
  @IsMongoId()
  profilePhotoAssetId?: string | null;

  @IsOptional()
  @IsMongoId()
  heroAssetId?: string | null;

  @IsOptional()
  @IsMongoId()
  resumeAssetId?: string | null;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => SocialLinkInputDto)
  socialLinks!: SocialLinkInputDto[];

  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => EngineeringInterestInputDto)
  engineeringInterests!: EngineeringInterestInputDto[];
}
