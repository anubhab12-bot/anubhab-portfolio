export type PublicationStatus = 'draft' | 'published' | 'archived';

export type AccentTheme = 'cyan' | 'blue' | 'violet' | 'emerald';

export type SectionKey =
  | 'hero'
  | 'about'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'interests'
  | 'education'
  | 'certifications'
  | 'contact';

export type AssetVisibility = 'private' | 'public';

export type AssetCategory = 'avatar' | 'hero' | 'project' | 'certificate' | 'resume' | 'og';

export type ContactMessageStatus = 'unread' | 'read' | 'archived';

export interface ApiEnvelope<T, M = undefined> {
  data: T;
  meta?: M;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; issue: string }>;
    correlationId?: string;
  };
}

export interface SocialLinkDto {
  platform: string;
  label: string;
  url: string;
  isPublic: boolean;
  sortOrder: number;
}

export interface PublicSocialLinkDto {
  platform: string;
  label: string;
  url: string;
  sortOrder: number;
}

export interface EngineeringInterestDto {
  title: string;
  description: string;
  tags: string[];
  isPublic: boolean;
}

export interface PublicEngineeringInterestDto {
  title: string;
  description: string;
  tags: string[];
}

export interface ProjectMetricDto {
  label: string;
  value: string;
}

export interface SectionConfigDto {
  key: SectionKey;
  label: string;
  visible: boolean;
  sortOrder: number;
}

export interface PublicAssetSummaryDto {
  id: string;
  displayName: string;
  url: string;
  mimeType: string;
  altText: string;
  width?: number | null;
  height?: number | null;
}

export interface PublicProfileDto {
  fullName: string;
  displayName: string;
  headline: string;
  professionalSummary: string;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  availabilityText?: string | null;
  profilePhoto?: PublicAssetSummaryDto | null;
  heroImage?: PublicAssetSummaryDto | null;
  hasResume: boolean;
  resumeUrl?: string | null;
  socialLinks: PublicSocialLinkDto[];
  engineeringInterests: PublicEngineeringInterestDto[];
}

export interface PublicExperienceDto {
  id: string;
  companyName: string;
  jobTitle: string;
  employmentType?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent: boolean;
  summary: string;
  responsibilities: string[];
  technologies: string[];
  sortOrder: number;
}

export interface PublicSkillDto {
  id: string;
  name: string;
  category: string;
  proficiencyLabel?: string | null;
  yearsExperience?: number | null;
  description?: string | null;
  icon?: string | null;
  sortOrder: number;
}

export interface PublicProjectDto {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  role?: string | null;
  technologies: string[];
  liveUrl?: string | null;
  sourceCodeUrl?: string | null;
  coverImage?: PublicAssetSummaryDto | null;
  gallery: PublicAssetSummaryDto[];
  startDate?: string | null;
  endDate?: string | null;
  highlights: string[];
  metrics: ProjectMetricDto[];
  featured: boolean;
  sortOrder: number;
}

export interface PublicEducationDto {
  id: string;
  institution: string;
  qualification: string;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  details?: string | null;
  sortOrder: number;
}

export interface PublicCertificationDto {
  id: string;
  name: string;
  issuer: string;
  issueDate?: string | null;
  expiryDate?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
  asset?: PublicAssetSummaryDto | null;
  sortOrder: number;
}

export interface PublicSiteSettingsDto {
  siteTitle: string;
  metaDescription: string;
  canonicalBaseUrl?: string | null;
  ogImage?: PublicAssetSummaryDto | null;
  accentTheme: AccentTheme;
  sections: SectionConfigDto[];
  footerText: string;
  contactFormEnabled: boolean;
}

export interface PublicPortfolioPayloadDto {
  profile: PublicProfileDto | null;
  siteSettings: PublicSiteSettingsDto;
  experiences: PublicExperienceDto[];
  skills: PublicSkillDto[];
  projects: PublicProjectDto[];
  education: PublicEducationDto[];
  certifications: PublicCertificationDto[];
  generatedAt: string;
}

export interface AdminUserSessionDto {
  id: string;
  email: string;
  role: 'owner';
  mfaEnabled: boolean;
  lastLoginAt?: string | null;
  csrfToken: string;
}

export interface AdminOverviewCountsDto {
  profileStatus: PublicationStatus | 'empty';
  experiences: Record<PublicationStatus, number>;
  skills: Record<PublicationStatus, number>;
  projects: Record<PublicationStatus, number>;
  education: Record<PublicationStatus, number>;
  certifications: Record<PublicationStatus, number>;
  assetsTotal: number;
  unreadMessages: number;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'cv_download'
  | 'profile_share'
  | 'project_click';

export interface VisitorSessionDto {
  sessionId: string;
  visitorName?: string | null;
  visitorRole?: string | null;
  visitorCompany?: string | null;
  visitPurpose?: string | null;
  visitCount: number;
  cvDownloadCount: number;
  shareCount: number;
  projectClickCount: number;
  userAgentSummary?: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface AdminAnalyticsDailyPointDto {
  date: string;
  views: number;
  cvDownloads: number;
  shares: number;
  projectClicks: number;
}

export interface AdminAnalyticsSummaryDto {
  totals: {
    uniqueVisitors: number;
    totalViews: number;
    cvDownloads: number;
    profileShares: number;
    projectClicks: number;
    feedbackCount: number;
  };
  dailySeries: AdminAnalyticsDailyPointDto[];
  projectBreakdown: Array<{
    projectSlug: string;
    projectTitle: string;
    clicks: number;
  }>;
  roleBreakdown: Array<{
    role: string;
    count: number;
  }>;
  visitors: VisitorSessionDto[];
  recentEvents: Array<{
    id: string;
    sessionId: string;
    visitorName?: string | null;
    visitorRole?: string | null;
    eventType: AnalyticsEventType;
    projectSlug?: string | null;
    projectTitle?: string | null;
    shareMethod?: string | null;
    createdAt: string;
  }>;
}

export interface PublicFeedbackDto {
  id: string;
  visitorName: string;
  visitorRole?: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AdminFeedbackDto extends PublicFeedbackDto {
  sessionId?: string | null;
  isVisible: boolean;
}
