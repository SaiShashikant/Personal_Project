import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { GraphModule } from './graph/graph.module.js';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [HealthModule, GraphModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
