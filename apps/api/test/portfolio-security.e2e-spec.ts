import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import request from 'supertest';
import { GlobalExceptionFilter } from '../src/platform/security/global-exception.filter';
import { AdminUser, AdminUserDocument } from '../src/modules/auth/admin-user.schema';

// Provide bootstrap env values before importing AppModule so fail-fast config validation runs cleanly.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/placeholder_overridden_in_before_all';
process.env.SESSION_SECRET = 'test-session-secret-with-at-least-32-characters-ok';
process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';

describe('Portfolio & Private Owner CMS Security (E2E)', () => {
  let mongod: MongoMemoryServer;
  let app: INestApplication;
  const ownerEmail = 'owner@example.test';
  const ownerPassword = 'StrongOwnerPassword!2026';

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    const { AppModule } = await import('../src/app.module');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();

    const adminModel = app.get<Model<AdminUserDocument>>(getModelToken(AdminUser.name));
    const passwordHash = await argon2.hash(ownerPassword, { type: argon2.argon2id });
    await adminModel.create({
      email: ownerEmail,
      passwordHash,
      role: 'owner',
    });
  });

  afterAll(async () => {
    await app?.close();
    await mongod?.stop();
  });

  it('rejects public access to admin endpoints and exposes no registration endpoint', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/overview').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/profile').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/audit-logs').expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/admin/projects')
      .send({ title: 'Hack' })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/register')
      .send({ email: 'attacker@evil.test', password: 'Password123456!' })
      .expect(404);
  });

  it('returns empty published portfolio initially and reports readiness', async () => {
    const ready = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(ready.body.status).toBe('ready');

    const res = await request(app.getHttpServer()).get('/api/v1/portfolio').expect(200);
    expect(res.body.data.profile).toBeNull();
    expect(res.body.data.projects).toEqual([]);
    expect(res.body.data.experiences).toEqual([]);
    expect(res.body.data.skills).toEqual([]);
  });

  it('enforces full draft -> preview -> publish -> unpublish -> logout lifecycle and CSRF', async () => {
    // 1. Login with wrong password fails cleanly.
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ email: ownerEmail, password: 'WrongPassword123!' })
      .expect(401);

    // 2. Owner login succeeds and returns HttpOnly cookie + CSRF token.
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ email: ownerEmail, password: ownerPassword })
      .expect(200);

    const rawSetCookie = loginRes.headers['set-cookie'];
    const setCookies = Array.isArray(rawSetCookie)
      ? rawSetCookie
      : rawSetCookie
        ? [rawSetCookie]
        : [];
    expect(setCookies.some((c) => c.toLowerCase().includes('httponly'))).toBe(true);
    const cookieHeader = setCookies[0].split(';')[0];
    const csrfToken = loginRes.body.data.csrfToken as string;
    expect(csrfToken).toBeTruthy();

    // 3. Write WITHOUT CSRF token is rejected with 403.
    await request(app.getHttpServer())
      .post('/api/v1/admin/projects')
      .set('Cookie', cookieHeader)
      .send({
        title: 'CSRF Blocked',
        slug: 'csrf-blocked',
        shortDescription: 'x',
        fullDescription: 'x',
        technologies: [],
        highlights: [],
        metrics: [],
        featured: false,
      })
      .expect(403);

    // 4. Write private profile fields and verify private email never leaks when emailPublic=false.
    await request(app.getHttpServer())
      .put('/api/v1/admin/profile')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Anubhab Nandi',
        displayName: 'Anubhab Nandi',
        headline: 'Full Stack Developer',
        professionalSummary: 'Test summary',
        location: 'Kolkata, India',
        locationPublic: true,
        email: 'secret-owner@example.test',
        emailPublic: false,
        phone: '+91-0000000000',
        phonePublic: false,
        availabilityText: 'Private note',
        availabilityPublic: false,
        socialLinks: [],
        engineeringInterests: [],
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch('/api/v1/admin/profile/publish')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    const pubProfile = await request(app.getHttpServer()).get('/api/v1/profile').expect(200);
    expect(pubProfile.body.data.fullName).toBe('Anubhab Nandi');
    expect(pubProfile.body.data.email).toBeNull();
    expect(pubProfile.body.data.phone).toBeNull();
    expect(pubProfile.body.data.availabilityText).toBeNull();
    expect(pubProfile.body.data.location).toBe('Kolkata, India');

    // 5. Create draft project; verify invisible publicly, visible in admin preview.
    const createProj = await request(app.getHttpServer())
      .post('/api/v1/admin/projects')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'SelfAiSeven',
        slug: 'selfaiseven',
        shortDescription: 'Draft AI project',
        fullDescription: 'Details pending',
        technologies: ['TypeScript'],
        liveUrl: 'https://selfaiseven.in/',
        highlights: [],
        metrics: [],
        featured: true,
      })
      .expect(201);

    const projectId = createProj.body.data.id as string;
    const beforePublish = await request(app.getHttpServer()).get('/api/v1/projects').expect(200);
    expect(beforePublish.body.data).toHaveLength(0);
    await request(app.getHttpServer()).get('/api/v1/projects/selfaiseven').expect(404);

    const preview = await request(app.getHttpServer())
      .get('/api/v1/admin/portfolio/preview')
      .set('Cookie', cookieHeader)
      .expect(200);
    expect(preview.body.data.projects).toHaveLength(1);

    // 6. Publish project; verify visible publicly.
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/projects/${projectId}/publish`)
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    const afterPublish = await request(app.getHttpServer())
      .get('/api/v1/projects/selfaiseven')
      .expect(200);
    expect(afterPublish.body.data.title).toBe('SelfAiSeven');

    // 7. Unpublish project; verify removed publicly.
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/projects/${projectId}/unpublish`)
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    await request(app.getHttpServer()).get('/api/v1/projects/selfaiseven').expect(404);

    // 8. Contact form is disabled by default and cannot alter portfolio content.
    await request(app.getHttpServer())
      .post('/api/v1/contact-messages')
      .send({
        senderName: 'Visitor',
        senderEmail: 'visitor@example.test',
        message: 'Hello, checking your portfolio contact endpoint!',
      })
      .expect(403);

    // 9. Logout invalidates the session immediately.
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/logout')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/session')
      .set('Cookie', cookieHeader)
      .expect(401);
  });
});
