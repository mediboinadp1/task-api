import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { AppError, type ErrorEnvelope } from './errors';

const JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json',
};

export function jsonResponse(
  statusCode: number,
  body: unknown,
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  };
}

export interface ErrorLogContext {
  requestId: string;
  operation: string;
  input: unknown;
}

export function formatErrorResponse(
  err: unknown,
  context: ErrorLogContext,
): APIGatewayProxyStructuredResultV2 {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logError(err, context);
    }
    return jsonResponse(err.statusCode, err.toEnvelope());
  }

  logError(err, context);
  const envelope: ErrorEnvelope = {
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  };
  return jsonResponse(500, envelope);
}

export function logError(err: unknown, context: ErrorLogContext): void {
  console.error(
    JSON.stringify({
      level: 'error',
      requestId: context.requestId,
      operation: context.operation,
      input: context.input,
      message: err instanceof Error ? err.message : String(err),
      name: err instanceof Error ? err.name : 'UnknownError',
    }),
  );
}
