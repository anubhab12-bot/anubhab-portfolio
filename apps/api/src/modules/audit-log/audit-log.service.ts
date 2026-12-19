import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './audit-log.schema';
import { buildPaginationMeta, normalizePagination } from '../../shared-kernel/domain-errors';

export interface RecordAuditInput {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  correlationId?: string | null;
  ip?: string | null;
}

export function maskIpPrefix(ip?: string | null): string | null {
  if (!ip) return null;
  const trimmed = ip.trim();
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.0` : 'ipv4';
  }
  if (trimmed.includes(':')) {
    return `${trimmed.split(':').slice(0, 3).join(':')}::`;
  }
  return null;
}

@Injectable()
export class AuditLogService {
  constructor(@InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLogDocument>) {}

  async record(input: RecordAuditInput): Promise<void> {
    await this.auditModel.create({
      actorId: new Types.ObjectId(input.actorId),
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary.slice(0, 500),
      correlationId: input.correlationId ?? null,
      ipPrefix: maskIpPrefix(input.ip),
    });
  }

  async list(query: {
    page?: number | string;
    limit?: number | string;
    entityType?: string;
    action?: string;
  }) {
    const { page, limit } = normalizePagination(query.page, query.limit, 100);
    const filter: Record<string, string> = {};
    if (query.entityType) {
      filter.entityType = query.entityType;
    }
    if (query.action) {
      filter.action = query.action;
    }

    const [items, total] = await Promise.all([
      this.auditModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.auditModel.countDocuments(filter),
    ]);

    return {
      data: items.map((item) => ({
        id: String(item._id),
        action: item.action,
        entityType: item.entityType,
        entityId: item.entityId ?? null,
        summary: item.summary,
        correlationId: item.correlationId ?? null,
        ipPrefix: item.ipPrefix ?? null,
        createdAt: item.createdAt?.toISOString() ?? new Date().toISOString(),
      })),
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}
