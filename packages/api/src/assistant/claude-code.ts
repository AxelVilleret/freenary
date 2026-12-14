import type { LanguageModelMiddleware, ToolSet } from "ai";
import { wrapLanguageModel } from "ai";
import { claudeCode, createAiSdkMcpServer } from "ai-sdk-provider-claude-code";
import type { ClaudeCodeSettings } from "ai-sdk-provider-claude-code";

import type { ResolvedAssistantModel } from "./subscription/types";

const TOOL_SERVER = "freenary";

const TOOL_PREFIX = `mcp__${TOOL_SERVER}__`;

const isolated = {
  permissionPrompts: "none",
  sdkOptions: { persistSession: false, strictMcpConfig: true },
  settingSources: [],
  tools: [],
} satisfies ClaudeCodeSettings;

type WrappedStream = Awaited<
  ReturnType<NonNullable<LanguageModelMiddleware["wrapStream"]>>
>["stream"];

type StreamPart =
  WrappedStream extends ReadableStream<infer Part> ? Part : never;

const bridgedName = (toolName: string): string | null =>
  toolName.startsWith(TOOL_PREFIX) ? toolName.slice(TOOL_PREFIX.length) : null;

export const unprefixToolPart = (part: StreamPart): StreamPart => {
  if (
    part.type !== "tool-call" &&
    part.type !== "tool-result" &&
    part.type !== "tool-input-start"
  ) {
    return part;
  }

  const name = bridgedName(part.toolName);

  return name === null ? part : { ...part, dynamic: false, toolName: name };
};

const unprefixTools = () =>
  new TransformStream<StreamPart, StreamPart>({
    transform: (part, controller) => {
      controller.enqueue(unprefixToolPart(part));
    },
  });

export const claudeCodeModel = (modelAlias: string): ResolvedAssistantModel => {
  let bridged: ToolSet = {};

  const withTools = () =>
    claudeCode(modelAlias, {
      ...isolated,
      allowedTools: Object.keys(bridged).map((name) => `${TOOL_PREFIX}${name}`),
      mcpServers: { [TOOL_SERVER]: createAiSdkMcpServer(TOOL_SERVER, bridged) },
    });

  return {
    instructions: (prompt) => prompt,
    model: wrapLanguageModel({
      middleware: {
        specificationVersion: "v4",
        wrapGenerate: ({ params }) => withTools().doGenerate(params),
        wrapStream: async ({ params }) => {
          const streamed = await withTools().doStream(params);

          return {
            ...streamed,
            stream: streamed.stream.pipeThrough(unprefixTools()),
          };
        },
      },
      model: claudeCode(modelAlias, isolated),
    }),
    tools: (tools) => {
      bridged = tools;

      return tools;
    },
  };
};
