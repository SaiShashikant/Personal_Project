import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { DependencyHealthIndicator } from './dependency-health.indicator.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly dependencies: DependencyHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.dependencies.supabase(),
      () => this.dependencies.gemini(),
      () => this.dependencies.upstash(),
      () => this.dependencies.pinecone(),
      () => this.dependencies.langfuse(),
    ]);
  }
}
