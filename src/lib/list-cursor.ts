import { ValidationError } from './errors';

export interface ListCursorPayload {
  lastEvaluatedKey: Record<string, unknown>;
  filterKey: string;
  indexName: 'GSI_CreatedAt' | 'GSI_Priority';
  sort: string;
  limit: number;
}

export function encodeListCursor(payload: ListCursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

export function decodeListCursor(raw: string): ListCursorPayload {
  try {
    const json = Buffer.from(raw, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as ListCursorPayload;
    if (!parsed.lastEvaluatedKey || !parsed.filterKey || !parsed.indexName || !parsed.sort || !parsed.limit) {
      throw new Error('missing fields');
    }
    return parsed;
  } catch {
    throw new ValidationError('Invalid cursor.', [{ field: 'cursor', issue: 'invalid_format' }]);
  }
}

export function resolveSortConfig(sort: string): {
  indexName: 'GSI_CreatedAt' | 'GSI_Priority';
  scanIndexForward: boolean;
} {
  switch (sort) {
    case 'createdAt':
      return { indexName: 'GSI_CreatedAt', scanIndexForward: true };
    case '-createdAt':
      return { indexName: 'GSI_CreatedAt', scanIndexForward: false };
    case 'priority':
      return { indexName: 'GSI_Priority', scanIndexForward: true };
    case '-priority':
      return { indexName: 'GSI_Priority', scanIndexForward: false };
    default:
      return { indexName: 'GSI_CreatedAt', scanIndexForward: false };
  }
}
