export const PUBLICATION_STATUSES = ['draft', 'published', 'archived'] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus: number = 400,
    public readonly details?: Array<{ field?: string; issue: string }>,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class NotFoundDomainError extends DomainError {
  constructor(entity: string) {
    super('NOT_FOUND', `${entity} was not found.`, 404);
  }
}

export class ConflictDomainError extends DomainError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
  }
}

export class UnauthorizedDomainError extends DomainError {
  constructor(message = 'Authentication required.') {
    super('UNAUTHORIZED', message, 401);
  }
}

export class ForbiddenDomainError extends DomainError {
  constructor(message = 'Access denied.') {
    super('FORBIDDEN', message, 403);
  }
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export function normalizePagination(
  rawPage?: number | string,
  rawLimit?: number | string,
  maxLimit = 50,
): PaginationParams {
  const parsedPage = Number(rawPage);
  const parsedLimit = Number(rawLimit);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(Math.floor(parsedLimit), maxLimit)
      : 20;
  return { page, limit };
}

export function buildPaginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}
