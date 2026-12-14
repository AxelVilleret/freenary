import { describe, expect, test } from "bun:test";

import { unprefixToolPart } from "./claude-code";

describe("unprefixToolPart", () => {
  test("gives a bridged Freenary tool its own name back, as a static tool", () => {
    expect(
      unprefixToolPart({
        dynamic: true,
        input: "{}",
        providerExecuted: true,
        toolCallId: "call-1",
        toolName: "mcp__freenary__getAccounts",
        type: "tool-call",
      })
    ).toMatchObject({ dynamic: false, toolName: "getAccounts" });
  });

  test("leaves a tool from another server as it is", () => {
    const part = {
      dynamic: true,
      input: "{}",
      providerExecuted: true,
      toolCallId: "call-2",
      toolName: "mcp__other__read",
      type: "tool-call",
    } as const;

    expect(unprefixToolPart(part)).toBe(part);
  });

  test("leaves parts without a tool untouched", () => {
    const part = {
      delta: "Bonjour",
      id: "text-1",
      type: "text-delta",
    } as const;

    expect(unprefixToolPart(part)).toBe(part);
  });
});
