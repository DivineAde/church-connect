import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiFailure, FieldError } from '@churchconnect/types';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { id?: string }>();
    const response = http.getResponse<Response>();

    let status = 500;
    let message = 'Something went wrong on our side.';
    let errors: FieldError[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.message;
      const body = exception.getResponse();
      if (typeof body === 'object' && 'errors' in body) errors = body.errors as FieldError[];
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = 409;
        message = 'A record with these details already exists.';
      } else if (exception.code === 'P2025') {
        status = 404;
        message = 'The record was not found.';
      }
    } else if (isBodyParserError(exception)) {
      status = exception.status;
      message = 'The request body could not be read.';
    }

    if (status >= 500) {
      this.logger.error(
        { err: exception instanceof Error ? exception.stack : String(exception) },
        'Request failed',
      );
    }

    const failure: ApiFailure = {
      success: false,
      message,
      code: CODES[status] ?? 'INTERNAL_ERROR',
      errors,
      requestId: String(request.id ?? ''),
    };
    response.status(status).json(failure);
  }
}

function isBodyParserError(value: unknown): value is { status: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    'status' in value &&
    typeof value.status === 'number' &&
    value.status < 500
  );
}
