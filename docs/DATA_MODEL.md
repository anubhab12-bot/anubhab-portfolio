# Data Model (MongoDB + Mongoose)

All content collections include `status` (`'draft' | 'published' | 'archived'`), `sortOrder`, `publishedAt`, `createdAt`, and `updatedAt`.

| Collection        | Singleton                       | Key Indexes                                                                   | Public Read Rule                                                  |
| ----------------- | ------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `adminUsers`      | Enforced by CLI (1 owner)       | `{ email: 1 }` unique                                                         | **Never exposed**                                                 |
| `sessions`        | No                              | `{ tokenHash: 1 }` unique, TTL `{ expiresAt: 1 }`                             | **Never exposed**                                                 |
| `profile`         | Yes (`singletonKey: 'primary'`) | `{ singletonKey: 1 }` unique                                                  | Only when `status: 'published'`; private fields stripped          |
| `experiences`     | No                              | `{ status: 1, sortOrder: 1, startDate: -1 }`                                  | Only `status: 'published'`                                        |
| `skills`          | No                              | `{ name: 1, category: 1 }` unique, `{ status: 1, category: 1, sortOrder: 1 }` | Only `status: 'published'`                                        |
| `projects`        | No                              | `{ slug: 1 }` unique, `{ status: 1, featured: -1, sortOrder: 1 }`             | Only `status: 'published'`                                        |
| `education`       | No                              | `{ status: 1, sortOrder: 1, startDate: -1 }`                                  | Only `status: 'published'`                                        |
| `certifications`  | No                              | `{ status: 1, sortOrder: 1, issueDate: -1 }`                                  | Only `status: 'published'`; `credentialId` stripped unless public |
| `siteSettings`    | Yes (`singletonKey: 'primary'`) | `{ singletonKey: 1 }` unique                                                  | Safe public subset only                                           |
| `assets`          | No                              | `{ storageKey: 1 }` unique, `{ visibility: 1, category: 1 }`                  | Only `visibility: 'public'`                                       |
| `contactMessages` | No                              | `{ status: 1, createdAt: -1 }`                                                | **Never exposed**                                                 |
| `auditLogs`       | No                              | `{ createdAt: -1 }`, `{ entityType: 1, entityId: 1, createdAt: -1 }`          | **Never exposed**                                                 |
