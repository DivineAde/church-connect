import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { ApiSuccess, PageMeta } from '@churchconnect/types';
import { map, Observable } from 'rxjs';

/** Return this from a handler to set the message or add pagination details. */
export class Result<T> {
  constructor(
    readonly data: T,
    readonly message = 'Request successful',
    readonly meta?: PageMeta,
  ) {}
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<ApiSuccess<unknown>> {
    return next.handle().pipe(
      map((value: unknown) => {
        // Files are sent as they are, not inside the JSON envelope.
        if (value instanceof StreamableFile) return value as never;
        const result = value instanceof Result ? value : new Result(value);
        return {
          success: true as const,
          message: result.message,
          data: result.data ?? null,
          ...(result.meta && { meta: result.meta }),
        };
      }),
    );
  }
}
