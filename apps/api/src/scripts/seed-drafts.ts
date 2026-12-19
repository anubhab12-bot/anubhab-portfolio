import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();
import * as mongoose from 'mongoose';
import { Experience, ExperienceSchema } from '../modules/experience/experience.schema';
import { Profile, ProfileSchema } from '../modules/profile/profile.schema';
import { Project, ProjectSchema } from '../modules/project/project.schema';
import {
  DEFAULT_SECTIONS,
  SiteSettings,
  SiteSettingsSchema,
} from '../modules/site-settings/site-settings.schema';
import { Skill, SkillSchema } from '../modules/skill/skill.schema';

/**
 * Idempotent draft-only seed based strictly on known facts from ANUBHAB_PORTFOLIO_ANTIGRAVITY_SPEC.md §2.
 * Nothing is published automatically. All unconfirmed details remain blank until the owner verifies them.
 */
async function run() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI must be set before running seed:drafts.');
  }

  await mongoose.connect(mongoUri);
  try {
    const ProfileModel = mongoose.model(Profile.name, ProfileSchema);
    const SettingsModel = mongoose.model(SiteSettings.name, SiteSettingsSchema);
    const ExperienceModel = mongoose.model(Experience.name, ExperienceSchema);
    const SkillModel = mongoose.model(Skill.name, SkillSchema);
    const ProjectModel = mongoose.model(Project.name, ProjectSchema);

    // 1. Default site settings (contact form disabled until owner enables it).
    await SettingsModel.updateOne(
      { singletonKey: 'primary' },
      {
        $setOnInsert: {
          singletonKey: 'primary',
          siteTitle: 'Anubhab Nandi — Portfolio',
          metaDescription: 'Personal developer portfolio of Anubhab Nandi — Full Stack Developer.',
          canonicalBaseUrl: '',
          ogImageAssetId: null,
          accentTheme: 'cyan',
          sections: DEFAULT_SECTIONS,
          footerText: '© Anubhab Nandi',
          contactFormEnabled: false,
        },
      },
      { upsert: true },
    );

    // 2. Profile (DRAFT ONLY; private fields blank until owner supplies and enables).
    await ProfileModel.updateOne(
      { singletonKey: 'primary' },
      {
        $setOnInsert: {
          singletonKey: 'primary',
          fullName: 'Anubhab Nandi',
          displayName: 'Anubhab Nandi',
          headline:
            'Full Stack Developer focused on backend engineering, integration & platform architecture',
          professionalSummary:
            'Draft summary: Approximately 3 years of stated experience across full-stack web development. Please verify and customize your summary, exact roles, and employment dates in the admin dashboard before publishing.',
          location: 'Kolkata, West Bengal, India',
          locationPublic: true,
          email: '',
          emailPublic: false,
          phone: '',
          phonePublic: false,
          availabilityText: '',
          availabilityPublic: false,
          profilePhotoAssetId: null,
          heroAssetId: null,
          resumeAssetId: null,
          socialLinks: [],
          engineeringInterests: [
            {
              title: 'System Design & Architecture',
              description: '',
              tags: ['Microservices', 'SOLID principles', 'Integration', 'Platform engineering'],
              isPublic: true,
            },
            {
              title: 'Applied AI Engineering',
              description: '',
              tags: ['AI applications', 'RAG', 'NLP', 'Embeddings', 'LLM integrations'],
              isPublic: true,
            },
          ],
          status: 'draft',
          publishedAt: null,
        },
      },
      { upsert: true },
    );

    // 3. Experience drafts (unconfirmed details intentionally left blank).
    const existingExpCount = await ExperienceModel.countDocuments();
    if (existingExpCount === 0) {
      await ExperienceModel.insertMany([
        {
          companyName: 'PwC',
          jobTitle: 'Associate',
          employmentType: '',
          location: '',
          startDate: null,
          endDate: null,
          isCurrent: true,
          summary:
            'Draft entry — please verify official title, business unit, dates, and responsibilities before publishing.',
          responsibilities: [],
          technologies: [],
          sortOrder: 0,
          status: 'draft',
          publishedAt: null,
        },
        {
          companyName: '',
          jobTitle: 'MERN-stack Trainee',
          employmentType: '',
          location: '',
          startDate: null,
          endDate: null,
          isCurrent: false,
          summary:
            'Draft entry — prior MERN-stack trainee experience (~7 months stated). Please add company name, official title, and exact dates before publishing.',
          responsibilities: [],
          technologies: ['MongoDB', 'React', 'Node.js'],
          sortOrder: 1,
          status: 'draft',
          publishedAt: null,
        },
        {
          companyName: '',
          jobTitle: 'Python / Django Developer',
          employmentType: '',
          location: '',
          startDate: null,
          endDate: null,
          isCurrent: false,
          summary:
            'Draft entry — prior Python development using Django with some Pandas exposure. Please add company name, official title, and exact dates before publishing.',
          responsibilities: [],
          technologies: ['Python', 'Django', 'Pandas'],
          sortOrder: 2,
          status: 'draft',
          publishedAt: null,
        },
      ]);
    }

    // 4. Skills (DRAFT ONLY; proficiencyLabel intentionally blank — owner sets levels).
    const skillGroups: Record<string, string[]> = {
      Languages: ['Python', 'JavaScript', 'TypeScript'],
      Backend: ['Node.js', 'NestJS', 'Django', 'Django REST Framework', 'REST APIs'],
      Frontend: ['Angular', 'React'],
      Databases: ['MongoDB', 'PostgreSQL'],
      'Caching & Messaging': ['Redis', 'RabbitMQ', 'Kafka', 'BullMQ'],
      'Engineering Interests': [
        'Microservices',
        'SOLID principles',
        'System design',
        'Architecture',
        'Integration',
        'Platform engineering',
      ],
      'AI Areas': ['AI applications', 'RAG', 'NLP', 'Embeddings', 'LLM integrations'],
    };

    let order = 0;
    for (const [category, names] of Object.entries(skillGroups)) {
      for (const name of names) {
        await SkillModel.updateOne(
          { name, category },
          {
            $setOnInsert: {
              name,
              category,
              proficiencyLabel: '',
              yearsExperience: null,
              description: '',
              icon: '',
              sortOrder: order++,
              status: 'draft',
              publishedAt: null,
            },
          },
          { upsert: true },
        );
      }
    }

    // 5. Draft project reference (no invented outcomes/metrics/stack).
    await ProjectModel.updateOne(
      { slug: 'selfaiseven' },
      {
        $setOnInsert: {
          title: 'SelfAiSeven',
          slug: 'selfaiseven',
          shortDescription:
            'Draft entry — AI-related web application. Please add verified description, stack, role, screenshots, and details before publishing.',
          fullDescription: '',
          role: '',
          technologies: [],
          liveUrl: 'https://selfaiseven.in/',
          sourceCodeUrl: '',
          coverImageAssetId: null,
          galleryAssetIds: [],
          startDate: null,
          endDate: null,
          highlights: [],
          metrics: [],
          featured: true,
          sortOrder: 0,
          status: 'draft',
          publishedAt: null,
        },
      },
      { upsert: true },
    );

    console.log('Draft seed completed. All entries remain in draft status pending owner review.');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('seed:drafts failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
