import { HumanMessage, type BaseMessage } from '@langchain/core/messages';
import { Inject, Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import type { BaseCheckpointSaver } from '@langchain/langgraph-checkpoint';
import { Command } from '@langchain/langgraph';
import { loadEnv } from '../load-env.js';
import type { CopilotStateStreamEvent } from '@sai/shared-types';
import {
  buildConversationGraph,
  iterateBadgeStream,
  messageText,
  readSnapshot,
  type BookingInterrupt,
  type ConversationResponder,
  type ConversationRetriever,
  type SceneAction,
} from './conversation-graph.js';
import { respondWithGemini } from './gemini-responder.js';
import { bindTrace, TurnTraceRecorder } from '../trace/turn-trace.js';
import { GRAPH_BOOKER, GRAPH_CHECKPOINTER, GRAPH_RESPONDER, GRAPH_RETRIEVER } from './graph.tokens.js';

type ConversationGraph = ReturnType<typeof buildConversationGraph>;

export interface ThreadTranscript {
  threadId: string;
  status: 'completed' | 'interrupted';
  badge: string;
  sceneAction: SceneAction | null;
  interrupt: BookingInterrupt | null;
  messages: { role: string; content: string }[];
}

@Injectable()
export class ConversationService implements OnModuleDestroy {
  private graphPromise: Promise<ConversationGraph> | null = null;
  private ownedSaver: PostgresSaver | null = null;

  constructor(
    @Inject(GRAPH_CHECKPOINTER) private readonly checkpointer: BaseCheckpointSaver | null,
    @Inject(GRAPH_RESPONDER) private readonly responder: ConversationResponder | null,
    @Inject(GRAPH_BOOKER) private readonly booker: ((summary: string) => Promise<void> | void) | null,
    @Inject(GRAPH_RETRIEVER) private readonly retriever: ConversationRetriever | null,
  ) {}

  async turn(threadId: string, content: string): Promise<ThreadTranscript> {
    const graph = await this.graph();
    try {
      await graph.invoke(
        { messages: [new HumanMessage(content)] },
        { configurable: { thread_id: threadId } },
      );
      return this.describe(threadId);
    } catch (error) {
      throw asClientError(error);
    }
  }

  async resume(threadId: string, approved: boolean): Promise<ThreadTranscript> {
    const graph = await this.graph();
    await graph.invoke(new Command({ resume: approved }), { configurable: { thread_id: threadId } });
    return this.describe(threadId);
  }

  async history(threadId: string): Promise<ThreadTranscript> {
    return this.describe(threadId);
  }

  async *streamTurn(
    threadId: string,
    content: string,
    traceparent?: string,
  ): AsyncGenerator<CopilotStateStreamEvent> {
    yield* this.streamWithTrace(traceparent, (graph) =>
      iterateBadgeStream(graph, threadId, { messages: [new HumanMessage(content)] }),
    );
  }

  async *streamResume(
    threadId: string,
    approved: boolean,
    traceparent?: string,
  ): AsyncGenerator<CopilotStateStreamEvent> {
    yield* this.streamWithTrace(traceparent, (graph) =>
      iterateBadgeStream(graph, threadId, new Command({ resume: approved })),
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.ownedSaver?.end();
  }

  private async *streamWithTrace(
    traceparent: string | undefined,
    open: (graph: ConversationGraph) => AsyncGenerator<CopilotStateStreamEvent>,
  ): AsyncGenerator<CopilotStateStreamEvent> {
    const trace = TurnTraceRecorder.start(traceparent);
    const graph = await this.graph();
    const iterator = open(graph);
    try {
      while (true) {
        const next = await bindTrace(trace, () => iterator.next());
        if (next.done) {
          break;
        }
        trace.mark(next.value.badge);
        const terminal = next.value.badge === 'completed' || next.value.badge === 'interrupted';
        yield terminal ? { ...next.value, trace: trace.summary() } : next.value;
      }
    } catch (error) {
      throw asClientError(error);
    } finally {
      await trace.publish();
    }
  }

  private async describe(threadId: string): Promise<ThreadTranscript> {
    const graph = await this.graph();
    return { threadId, ...(await describeThread(graph, threadId)) };
  }

  private graph(): Promise<ConversationGraph> {
    this.graphPromise ??= this.compile().catch((error: unknown) => {
      this.graphPromise = null;
      throw error;
    });
    return this.graphPromise;
  }

  private async compile(): Promise<ConversationGraph> {
    loadEnv();
    const checkpointer = this.checkpointer ?? (await this.openPostgres());
    const respond = this.responder ?? ((messages, context) => respondWithGemini(messages, context));
    return buildConversationGraph({
      checkpointer,
      respond,
      retrieve: this.retriever ?? undefined,
      bookIntroCall: this.booker ?? undefined,
    });
  }

  private async openPostgres(): Promise<PostgresSaver> {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    const saver = PostgresSaver.fromConnString(connectionString);
    await saver.setup();
    this.ownedSaver = saver;
    return saver;
  }
}

function asClientError(error: unknown): unknown {
  const message = error instanceof Error ? error.message : 'Graph turn failed';
  if (message.includes('Gemini') || message.includes('GEMINI_API_KEY')) {
    return new ServiceUnavailableException(message);
  }
  return error instanceof Error ? error : new Error(message);
}

function serialize(messages: BaseMessage[]): ThreadTranscript['messages'] {
  return messages.map((message) => ({
    role: message.getType() === 'human' ? 'user' : message.getType() === 'ai' ? 'assistant' : message.getType(),
    content: messageText(message),
  }));
}

async function describeThread(
  graph: ConversationGraph,
  threadId: string,
): Promise<Omit<ThreadTranscript, 'threadId'>> {
  const snapshot = await readSnapshot(graph, threadId);
  return {
    status: snapshot.interrupted ? 'interrupted' : 'completed',
    badge: snapshot.interrupted ? 'interrupted' : snapshot.badge,
    sceneAction: snapshot.sceneAction,
    interrupt: snapshot.interrupt,
    messages: serialize(snapshot.messages),
  };
}
