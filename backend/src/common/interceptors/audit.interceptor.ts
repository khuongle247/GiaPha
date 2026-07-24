import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditTrail');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, user } = request;

    const startTime = Date.now();
    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        const userId = user?.id || 'GUEST';
        const userEmail = user?.email || 'N/A';
        const role = user?.role || 'N/A';

        // Sanitize body to avoid logging sensitive data (passwords, tokens, secrets)
        const sanitizedBody = { ...body };
        for (const key of Object.keys(sanitizedBody)) {
          const lowerKey = key.toLowerCase();
          if (
            lowerKey.includes('password') ||
            lowerKey.includes('token') ||
            lowerKey.includes('secret') ||
            lowerKey.includes('auth') ||
            lowerKey.includes('cookie') ||
            lowerKey.includes('credential')
          ) {
            sanitizedBody[key] = '[HIDDEN]';
          }
        }
        
        // Truncate base64 avatar images in logs to keep logs readable
        if (sanitizedBody.avatar && sanitizedBody.avatar.startsWith('data:')) {
          sanitizedBody.avatar = `${sanitizedBody.avatar.substring(0, 30)}... [TRUNCATED]`;
        }

        this.logger.log(
          `[ACTION] User: ${userId} (${userEmail}, Role: ${role}) | ` +
          `Method: ${method} | URL: ${url} | ` +
          `Body: ${JSON.stringify(sanitizedBody)} | Duration: ${duration}ms`
        );
      }),
    );
  }
}
