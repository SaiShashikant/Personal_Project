import { HumanMessage } from '@langchain/core/messages';
import { Command, MemorySaver } from '@langchain/langgraph';
import { buildConversationGraph, collectBadgeStream, messageText, readSnapshot, readThread } from './conversation-graph.js';

const respond = async (messages: { getType: () => string; content: unknown }[]) => {
  const humans = messages.filter((message) => message.getType() === 'human').map((message) => messageText(message));
  return `ack:${humans.join('|')}`;
};

describe('conversation graph', () => {
  it('restores the full transcript after the graph is compiled again', async () => {
    const checkpointer = new MemorySaver();
    const threadId = 'thread-memory';
    const first = buildConversationGraph({ checkpointer, respond });

    await first.invoke(
      { messages: [new HumanMessage('hello')] },
      { configurable: { thread_id: threadId } },
    );

    const restarted = buildConversationGraph({ checkpointer, respond });
    expect((await readThread(restarted, threadId)).map(messageText)).toEqual(['hello', 'ack:hello']);

    await restarted.invoke(
      { messages: [new HumanMessage('again')] },
      { configurable: { thread_id: threadId } },
    );

    expect((await readThread(restarted, threadId)).map(messageText)).toEqual([
      'hello',
      'ack:hello',
      'again',
      'ack:hello|again',
    ]);
  });

  it('focuses a 3D node without booking a call', async () => {
    const bookings: string[] = [];
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      respond: async () => {
        throw new Error('rag should not run');
      },
      bookIntroCall: (summary) => {
        bookings.push(summary);
      },
    });

    await graph.invoke(
      { messages: [new HumanMessage('show the Kovaad architecture')] },
      { configurable: { thread_id: 'thread-scene' } },
    );

    const snapshot = await readSnapshot(graph, 'thread-scene');
    expect(snapshot.sceneAction).toEqual({ targetNodeId: 'kovaad', action: 'focus' });
    expect(snapshot.messages.map(messageText)).toEqual([
      'show the Kovaad architecture',
      'Focusing the Ko-VaaD architecture (kovaad.ai).',
    ]);
    expect(bookings).toEqual([]);
  });

  it('pauses book_intro_call until resume and does not book before then', async () => {
    const bookings: string[] = [];
    const checkpointer = new MemorySaver();
    const threadId = 'thread-booking';
    const config = { configurable: { thread_id: threadId } };
    const first = buildConversationGraph({
      checkpointer,
      respond: async () => 'unused',
      bookIntroCall: (summary) => {
        bookings.push(summary);
      },
    });

    await first.invoke({ messages: [new HumanMessage('book an intro call')] }, config);

    expect(bookings).toEqual([]);
    expect((await readSnapshot(first, threadId)).interrupt).toMatchObject({
      tool: 'book_intro_call',
    });

    const restarted = buildConversationGraph({
      checkpointer,
      respond: async () => 'unused',
      bookIntroCall: (summary) => {
        bookings.push(summary);
      },
    });
    expect((await readSnapshot(restarted, threadId)).interrupted).toBe(true);
    expect(bookings).toEqual([]);

    await restarted.invoke(new Command({ resume: true }), config);

    expect(bookings).toEqual(['book an intro call']);
    expect((await readThread(restarted, threadId)).map(messageText).at(-1)).toBe('Intro call booked.');
    expect((await readSnapshot(restarted, threadId)).interrupted).toBe(false);
  });

  it('does not book the intro call when resume is false', async () => {
    const bookings: string[] = [];
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      respond: async () => 'unused',
      bookIntroCall: (summary) => {
        bookings.push(summary);
      },
    });
    const config = { configurable: { thread_id: 'thread-decline' } };

    await graph.invoke({ messages: [new HumanMessage('book an intro call')] }, config);
    await graph.invoke(new Command({ resume: false }), config);

    expect(bookings).toEqual([]);
    expect((await readThread(graph, 'thread-decline')).map(messageText).at(-1)).toBe(
      'Intro call was not booked.',
    );
  });

  it('streams retrieval badges and finishes on the reply', async () => {
    const graph = buildConversationGraph({ checkpointer: new MemorySaver(), respond });
    const events = await collectBadgeStream(
      graph,
      'thread-stream',
      { messages: [new HumanMessage('how does checkpointing work')] },
    );

    expect(events.map((event) => event.badge)).toEqual([
      'routing',
      'retrieving',
      'reranking',
      'synthesizing',
      'completed',
    ]);
    expect(events.at(-1)).toMatchObject({
      threadId: 'thread-stream',
      message: 'ack:how does checkpointing work',
    });
    expect(events.every((event) => event.timestamp.length > 0)).toBe(true);
  });

  it('answers a named architecture and focuses that blueprint', async () => {
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      respond: async () => 'Kovaad is the production system in the indexed documents.',
    });
    const events = await collectBadgeStream(graph, 'thread-kovaad-detail', {
      messages: [new HumanMessage('what is Kovaad?')],
    });
    expect(events.map((event) => event.badge)).toEqual([
      'routing',
      'retrieving',
      'reranking',
      'synthesizing',
      'completed',
    ]);
    expect(events.at(-1)?.message).toBe('Kovaad is the production system in the indexed documents.');
    expect(events.at(-1)?.sceneAction).toEqual({ targetNodeId: 'kovaad', action: 'focus' });
  });

  it('passes retrieved passages into synthesis', async () => {
    let citations: string[] = [];
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      retrieve: async () => ({
        reranker: 'lexical-fallback',
        passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver keeps the thread.', score: 0.91 }],
      }),
      respond: async (_messages, context) => {
        citations = context?.passages.map((passage) => passage.citation) ?? [];
        return 'grounded';
      },
    });
    const events = await collectBadgeStream(graph, 'thread-grounded', {
      messages: [new HumanMessage('how does checkpointing work')],
    });
    expect(citations).toEqual(['project-requirements#checkpoint']);
    expect(events.at(-1)?.message).toBe('grounded');
  });

  it('attaches reranked passages when a retriever is configured', async () => {
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      respond,
      retrieve: async () => ({
        reranker: 'lexical-fallback',
        passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver keeps the thread.', score: 0.91 }],
      }),
    });
    const events = await collectBadgeStream(graph, 'thread-retrieve', {
      messages: [new HumanMessage('how does checkpointing work')],
    });
    expect(events.find((event) => event.badge === 'reranking')).toMatchObject({
      reranker: 'lexical-fallback',
      passages: [{ citation: 'project-requirements#checkpoint', score: 0.91 }],
    });
  });

  it('streams a scene focus before the turn completes', async () => {
    const graph = buildConversationGraph({
      checkpointer: new MemorySaver(),
      respond: async () => {
        throw new Error('rag should not run');
      },
    });

    const events = await collectBadgeStream(
      graph,
      'thread-scene-stream',
      { messages: [new HumanMessage('show the Kovaad architecture')] },
    );

    expect(events.map((event) => event.badge)).toEqual(['routing', 'synthesizing', 'completed']);
    expect(events.at(-1)?.sceneAction).toEqual({ targetNodeId: 'kovaad', action: 'focus' });
    expect(events.at(-1)?.message).toBe('Focusing the Ko-VaaD architecture (kovaad.ai).');
  });

  it('streams the booking interrupt and only books after resume', async () => {
    const bookings: string[] = [];
    const checkpointer = new MemorySaver();
    const graph = buildConversationGraph({
      checkpointer,
      respond: async () => 'unused',
      bookIntroCall: (summary) => {
        bookings.push(summary);
      },
    });

    const paused = await collectBadgeStream(
      graph,
      'thread-book-stream',
      { messages: [new HumanMessage('book an intro call')] },
    );

    expect(paused.map((event) => event.badge)).toEqual(['routing', 'interrupted']);
    expect(bookings).toEqual([]);

    const resumed = await collectBadgeStream(graph, 'thread-book-stream', new Command({ resume: true }));

    expect(resumed.map((event) => event.badge)).toEqual(['completed']);
    expect(resumed[0]?.message).toBe('Intro call booked.');
    expect(bookings).toEqual(['book an intro call']);
  });
});
