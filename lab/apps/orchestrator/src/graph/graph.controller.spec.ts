import { INestApplication } from '@nestjs/common';
import { MemorySaver } from '@langchain/langgraph';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { MemoryStore } from '@sai/shared-types';
import { EDGE_STORE } from '../edge/edge.service.js';
import { GRAPH_BOOKER, GRAPH_CHECKPOINTER, GRAPH_RESPONDER, GraphModule } from './graph.module.js';
import type { ConversationResponder } from './conversation-graph.js';

const respond: ConversationResponder = async (messages) => {
  const humans = messages.filter((message) => message.getType() === 'human');
  const last = humans.at(-1);
  const content = typeof last?.content === 'string' ? last.content : '';
  return `ack:${content}`;
};

describe('graph thread routes', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [GraphModule],
    })
      .overrideProvider(GRAPH_CHECKPOINTER)
      .useValue(new MemorySaver())
      .overrideProvider(GRAPH_RESPONDER)
      .useValue(respond)
      .overrideProvider(EDGE_STORE)
      .useValue(new MemoryStore())
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns the saved transcript for the same thread without calling the model again', async () => {
    await request(app.getHttpServer())
      .post('/graph/threads/thread-http/messages')
      .send({ content: 'hello' })
      .expect(201);

    const history = await request(app.getHttpServer()).get('/graph/threads/thread-http').expect(200);

    expect(history.body).toEqual({
      threadId: 'thread-http',
      status: 'completed',
      badge: 'completed',
      sceneAction: { targetNodeId: 'architecture', action: 'focus' },
      interrupt: null,
      messages: [
        { role: 'user', content: 'hello' },
        { role: 'assistant', content: 'ack:hello' },
      ],
    });
  });

  it('allows another message after 15 requests while the hourly cap is off', async () => {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      await request(app.getHttpServer())
        .post('/graph/threads/thread-limit/messages')
        .set('x-forwarded-for', '203.0.113.15')
        .send({ content: `question ${attempt}` })
        .expect(201);
    }
    await request(app.getHttpServer())
      .post('/graph/threads/thread-limit/messages')
      .set('x-forwarded-for', '203.0.113.15')
      .send({ content: 'one more' })
      .expect(201);
  });

  it('answers a repeated question from the cache without calling the model again', async () => {
    let calls = 0;
    const cachedApp = await createApp({
      responder: async () => {
        calls += 1;
        return 'cached answer';
      },
    });
    try {
      await request(cachedApp.getHttpServer())
        .post('/graph/threads/thread-cache-a/messages')
        .send({ content: 'How does checkpointing work?' })
        .expect(201);
      const repeat = await request(cachedApp.getHttpServer())
        .post('/graph/threads/thread-cache-b/messages')
        .send({ content: 'how does checkpointing work' })
        .expect(201);
      expect(calls).toBe(1);
      expect(repeat.body.messages.at(-1)).toEqual({ role: 'assistant', content: 'cached answer' });
      expect(repeat.headers['x-cache']).toBe('hit');

      const streamed = await request(cachedApp.getHttpServer())
        .post('/graph/threads/thread-cache-c/stream')
        .send({ content: 'how does checkpointing work' })
        .expect(200);
      expect(calls).toBe(1);
      expect(streamed.headers['x-cache']).toBe('hit');
      expect(streamed.text).toContain('cached answer');
      expect(streamed.text).toContain('cached-replay');
    } finally {
      await cachedApp.close();
    }
  });

  it('rejects an empty message', async () => {
    await request(app.getHttpServer())
      .post('/graph/threads/thread-http/messages')
      .send({ content: '   ' })
      .expect(400);
  });

  it('returns 503 when Gemini cannot complete the reply', async () => {
    const failing = await Test.createTestingModule({
      imports: [GraphModule],
    })
      .overrideProvider(GRAPH_CHECKPOINTER)
      .useValue(new MemorySaver())
      .overrideProvider(GRAPH_RESPONDER)
      .useValue(async () => {
        throw new Error('Gemini reply failed with HTTP 402');
      })
      .overrideProvider(EDGE_STORE)
      .useValue(new MemoryStore())
      .compile();
    const failingApp = failing.createNestApplication();
    await failingApp.init();
    try {
      const response = await request(failingApp.getHttpServer())
        .post('/graph/threads/thread-gemini/messages')
        .send({ content: 'hello' })
        .expect(503);
      expect(response.body.message).toBe('Gemini reply failed with HTTP 402');
    } finally {
      await failingApp.close();
    }
  });

  it('holds book_intro_call until resume is true', async () => {
    const bookings: string[] = [];
    const bookingApp = await createApp({
      booker: (summary) => {
        bookings.push(summary);
      },
    });
    try {
      const paused = await request(bookingApp.getHttpServer())
        .post('/graph/threads/thread-book/messages')
        .send({ content: 'book an intro call' })
        .expect(201);
      expect(paused.body.status).toBe('interrupted');
      expect(paused.body.interrupt).toMatchObject({ tool: 'book_intro_call', summary: 'book an intro call' });
      expect(bookings).toEqual([]);

      const resumed = await request(bookingApp.getHttpServer())
        .post('/graph/threads/thread-book/resume')
        .send({ resume: true })
        .expect(200);
      expect(resumed.body.status).toBe('completed');
      expect(resumed.body.messages.at(-1)).toEqual({ role: 'assistant', content: 'Intro call booked.' });
      expect(bookings).toEqual(['book an intro call']);
    } finally {
      await bookingApp.close();
    }
  });

  it('streams retrieval badges and keeps a booking paused until resume', async () => {
    const bookings: string[] = [];
    const bookingApp = await createApp({
      booker: (summary) => {
        bookings.push(summary);
      },
    });
    try {
      const retrieval = await request(bookingApp.getHttpServer())
        .post('/graph/threads/thread-sse/stream')
        .send({ content: 'how does checkpointing work' })
        .expect(200)
        .expect('Content-Type', /text\/event-stream/);
      expect(badgesFrom(retrieval.text)).toEqual([
        'routing',
        'retrieving',
        'reranking',
        'synthesizing',
        'completed',
      ]);
      expect(eventsFrom(retrieval.text).at(-1)?.trace?.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);

      const paused = await request(bookingApp.getHttpServer())
        .post('/graph/threads/thread-sse-book/stream')
        .send({ content: 'book an intro call' })
        .expect(200);
      expect(badgesFrom(paused.text)).toEqual(['routing', 'interrupted']);
      expect(bookings).toEqual([]);

      const resumed = await request(bookingApp.getHttpServer())
        .post('/graph/threads/thread-sse-book/stream')
        .send({ resume: true })
        .expect(200);
      const resumedEvents = eventsFrom(resumed.text);
      expect(resumedEvents.map((event) => event.badge)).toEqual(['completed']);
      expect(resumedEvents[0]?.message).toBe('Intro call booked.');
      expect(bookings).toEqual(['book an intro call']);
    } finally {
      await bookingApp.close();
    }
  });
});

function eventsFrom(body: string): { badge: string; message?: string; trace?: { traceparent: string } }[] {
  return body
    .split('\n\n')
    .map((block) => block.split('\n').find((line) => line.startsWith('data: ')))
    .filter((line): line is string => Boolean(line))
    .map((line) => JSON.parse(line.slice('data: '.length)) as { badge: string; message?: string });
}

function badgesFrom(body: string): string[] {
  return eventsFrom(body).map((event) => event.badge);
}

async function createApp(overrides?: {
  booker?: (summary: string) => void;
  responder?: ConversationResponder;
}): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({ imports: [GraphModule] })
    .overrideProvider(GRAPH_CHECKPOINTER)
    .useValue(new MemorySaver())
    .overrideProvider(GRAPH_RESPONDER)
    .useValue(overrides?.responder ?? respond)
    .overrideProvider(EDGE_STORE)
    .useValue(new MemoryStore());
  if (overrides?.booker) {
    builder.overrideProvider(GRAPH_BOOKER).useValue(overrides.booker);
  }
  const moduleRef = await builder.compile();
  const application = moduleRef.createNestApplication();
  await application.init();
  return application;
}
