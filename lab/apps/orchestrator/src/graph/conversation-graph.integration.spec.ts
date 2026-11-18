import { HumanMessage } from '@langchain/core/messages';
import { Command } from '@langchain/langgraph';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { loadEnv } from '../load-env.js';
import { buildConversationGraph, messageText, readSnapshot, readThread } from './conversation-graph.js';

loadEnv();

const databaseUrl = process.env.DATABASE_URL;
const respond = async (messages: { getType: () => string; content: unknown }[]) => {
  const humans = messages.filter((message) => message.getType() === 'human').map((message) => messageText(message));
  return `ack:${humans.join('|')}`;
};

describe('postgres conversation checkpoint', () => {
  it.skipIf(!databaseUrl)(
    'recovers the transcript after the checkpointer connection is closed',
    async () => {
      const threadId = `thread-${crypto.randomUUID()}`;
      const first = PostgresSaver.fromConnString(databaseUrl!);
      await first.setup();
      try {
        const graph = buildConversationGraph({ checkpointer: first, respond });
        await graph.invoke(
          { messages: [new HumanMessage('hello from postgres')] },
          { configurable: { thread_id: threadId } },
        );
      } finally {
        await first.end();
      }

      const second = PostgresSaver.fromConnString(databaseUrl!);
      try {
        const restarted = buildConversationGraph({ checkpointer: second, respond });
        expect((await readThread(restarted, threadId)).map(messageText)).toEqual([
          'hello from postgres',
          'ack:hello from postgres',
        ]);
      } finally {
        await second.end();
      }
    },
    30_000,
  );

  it.skipIf(!databaseUrl)(
    'keeps book_intro_call interrupted in Postgres until resume',
    async () => {
      const threadId = `thread-${crypto.randomUUID()}`;
      const bookings: string[] = [];
      const config = { configurable: { thread_id: threadId } };
      const first = PostgresSaver.fromConnString(databaseUrl!);
      await first.setup();
      try {
        const graph = buildConversationGraph({
          checkpointer: first,
          respond,
          bookIntroCall: (summary) => {
            bookings.push(summary);
          },
        });
        await graph.invoke({ messages: [new HumanMessage('book an intro call')] }, config);
        expect(bookings).toEqual([]);
        expect((await readSnapshot(graph, threadId)).interrupted).toBe(true);
      } finally {
        await first.end();
      }

      const second = PostgresSaver.fromConnString(databaseUrl!);
      try {
        const restarted = buildConversationGraph({
          checkpointer: second,
          respond,
          bookIntroCall: (summary) => {
            bookings.push(summary);
          },
        });
        expect((await readSnapshot(restarted, threadId)).interrupt).toMatchObject({
          tool: 'book_intro_call',
        });
        expect(bookings).toEqual([]);
        await restarted.invoke(new Command({ resume: true }), config);
        expect(bookings).toEqual(['book an intro call']);
      } finally {
        await second.end();
      }
    },
    30_000,
  );
});
