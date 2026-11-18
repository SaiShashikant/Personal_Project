import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { RATE_LIMIT_ENABLED } from './rate-limit.js';
import { EdgeService } from './edge.service.js';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(private readonly edge: EdgeService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!RATE_LIMIT_ENABLED) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const decision = await this.edge.allow(clientIp(request));
    if (!decision.allowed) {
      throw new HttpException('429 Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}

export function clientIp(request: Request): string {
  const header = request.headers['x-forwarded-for'];
  const forwarded = Array.isArray(header) ? header[0] : header;
  const first = forwarded?.split(',')[0]?.trim();
  return first || request.ip || 'unknown';
}
