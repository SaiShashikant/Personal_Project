import { BadRequestException, Body, Controller, Get, Headers, HttpCode, Param, Post, Res, UseGuards } from '@nestjs/common';
import type { CopilotStateStreamEvent } from '@sai/shared-types';
import type { Response } from 'express';
import { EdgeService, type CachedAnswer } from '../edge/edge.service.js';
import { RateLimitGuard } from '../edge/rate-limit.guard.js';
import { routeByText, type SceneAction } from './conversation-graph.js';
import { ConversationService, type ThreadTranscript } from './conversation.service.js';

@Controller('graph')
export class GraphController {
  constructor(
    private readonly conversations: ConversationService,
    private readonly edge: EdgeService,
  ) {}

  @Post('threads/:threadId/messages')
  @HttpCode(201)
  @UseGuards(RateLimitGuard)
  async postMessage(
    @Param('threadId') threadId: string,
    @Body() body: { content?: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const content = body?.content?.trim();
    if (!content) {
      throw new BadRequestException('content is required');
    }
    const cached = await this.cachedAnswer(content);
    if (cached) {
      response.setHeader('x-cache', 'hit');
      return cachedTranscript(threadId, content, cached);
    }
    const result = await this.conversations.turn(threadId, content);
    await this.remember(content, result);
    return result;
  }

  @Get('threads/:threadId')
  history(@Param('threadId') threadId: string) {
    return this.conversations.history(threadId);
  }

  @Post('threads/:threadId/resume')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  resume(@Param('threadId') threadId: string, @Body() body: { resume?: boolean }) {
    if (typeof body?.resume !== 'boolean') {
      throw new BadRequestException('resume must be true or false');
    }
    return this.conversations.resume(threadId, body.resume);
  }

  @Post('threads/:threadId/stream')
  @UseGuards(RateLimitGuard)
  async stream(
    @Param('threadId') threadId: string,
    @Body() body: { content?: string; resume?: boolean },
    @Res() response: Response,
    @Headers('traceparent') traceparent?: string,
  ) {
    const content = typeof body?.content === 'string' ? body.content.trim() : '';
    const resume = body?.resume;
    const hasResume = typeof resume === 'boolean';
    if (!content && !hasResume) {
      throw new BadRequestException(
        body !== null && typeof body === 'object' && 'resume' in body
          ? 'resume must be true or false'
          : 'content is required',
      );
    }

    response.status(200);
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');

    const cached = content ? await this.cachedAnswer(content) : null;
    if (cached) {
      response.setHeader('x-cache', 'hit');
      for (const event of replayCachedAnswer(threadId, cached)) {
        response.write(`data: ${JSON.stringify(event)}\n\n`);
      }
      response.end();
      return;
    }

    try {
      const events =
        hasResume && !content
          ? this.conversations.streamResume(threadId, resume, traceparent)
          : this.conversations.streamTurn(threadId, content, traceparent);
      const seen: CopilotStateStreamEvent[] = [];
      for await (const event of events) {
        seen.push(event);
        response.write(`data: ${JSON.stringify(event)}\n\n`);
      }
      const last = seen.at(-1);
      if (content && last?.badge === 'completed' && last.message) {
        const worker = routeByText(content);
        if (worker !== 'booking') {
          const scene = last.sceneAction;
          const ranked = seen.find((event) => event.badge === 'reranking');
          await this.edge.writeAnswer(content, {
            message: last.message,
            sceneAction: scene?.action === 'focus' ? { targetNodeId: scene.targetNodeId, action: 'focus' } : null,
            worker,
            passages: ranked?.passages,
            reranker: ranked?.reranker,
            trace: last.trace,
          });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Graph turn failed';
      response.write(`event: error\ndata: ${JSON.stringify({ message })}\n\n`);
    }
    response.end();
  }

  private async cachedAnswer(content: string): Promise<CachedAnswer | null> {
    if (routeByText(content) === 'booking') {
      return null;
    }
    return this.edge.readAnswer(content);
  }

  private async remember(content: string, result: ThreadTranscript): Promise<void> {
    const worker = routeByText(content);
    const message = result.messages.at(-1)?.content;
    if (result.status !== 'completed' || worker === 'booking' || !message) {
      return;
    }
    await this.edge.writeAnswer(content, { message, sceneAction: result.sceneAction, worker });
  }
}

function cachedTranscript(threadId: string, content: string, cached: CachedAnswer): ThreadTranscript {
  return {
    threadId,
    status: 'completed',
    badge: 'completed',
    sceneAction: cached.sceneAction,
    interrupt: null,
    messages: [
      { role: 'user', content },
      { role: 'assistant', content: cached.message },
    ],
  };
}

function replayCachedAnswer(threadId: string, cached: CachedAnswer): CopilotStateStreamEvent[] {
  const timestamp = new Date().toISOString();
  const sceneAction: SceneAction | undefined = cached.sceneAction ?? undefined;
  const badges =
    cached.worker === 'scene'
      ? (['routing', 'synthesizing', 'completed'] as const)
      : (['routing', 'retrieving', 'reranking', 'synthesizing', 'completed'] as const);
  const trace = cached.trace ?? cachedReplayTrace(badges);
  return badges.map((badge) => ({
    threadId,
    badge,
    timestamp,
    ...(badge === 'synthesizing' || badge === 'completed' ? { message: cached.message, sceneAction } : {}),
    ...(badge === 'reranking' && cached.passages
      ? { passages: cached.passages, reranker: cached.reranker ?? undefined }
      : {}),
    ...(badge === 'completed' ? { trace } : {}),
  }));
}

function cachedReplayTrace(badges: readonly CopilotStateStreamEvent['badge'][]): NonNullable<CachedAnswer['trace']> {
  return {
    traceId: 'cached-replay',
    traceparent: `00-${'0'.repeat(32)}-${'0'.repeat(16)}-01`,
    durationMs: 0,
    spans: badges.map((name) => ({
      name,
      durationMs: 0,
      inputTokens: null,
      outputTokens: null,
      costUsd: null,
    })),
    langfuseUrl: null,
  };
}
