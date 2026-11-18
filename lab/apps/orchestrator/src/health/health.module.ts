import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { DependencyHealthIndicator } from './dependency-health.indicator.js';
import { HealthController } from './health.controller.js';
import { PROBE_PORTS, createProbePorts } from './probe-ports.js';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    DependencyHealthIndicator,
    {
      provide: PROBE_PORTS,
      useFactory: () => createProbePorts(),
    },
  ],
})
export class HealthModule {}
