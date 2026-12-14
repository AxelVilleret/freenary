import { settings } from "@freenary/instance-config";

export const isAssistantConfigured = (): boolean =>
  settings.AI_CLAUDE_CODE_MODEL !== undefined ||
  (settings.AI_BASE_URL !== undefined && settings.AI_MODEL !== undefined);

export const assistantModelId = (): string | null => {
  if (settings.AI_CLAUDE_CODE_MODEL !== undefined) {
    return `Claude Code (${settings.AI_CLAUDE_CODE_MODEL})`;
  }

  return isAssistantConfigured() ? (settings.AI_MODEL ?? null) : null;
};
