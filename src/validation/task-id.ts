import { z } from 'zod';
import { ValidationError } from '../lib/errors';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateTaskId(rawId: string | undefined): string {
  if (!rawId) {
    throw new ValidationError('Task id is required.', [{ field: 'id', issue: 'missing' }]);
  }

  const result = z.string().regex(UUID_V4_REGEX, 'id must be a valid UUID v4').safeParse(rawId);
  if (!result.success) {
    throw new ValidationError('Task id must be a valid UUID v4.', [
      { field: 'id', issue: 'invalid_format' },
    ]);
  }

  return result.data;
}
