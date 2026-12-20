/**
 * Constants for KallyAI MCP Server
 */

import { createRequire } from "node:module";

// Use the installed package version for discovery, CLI output and the API client.
export const VERSION: string = createRequire(import.meta.url)("../package.json").version;
export const USER_AGENT = "KallyAI-MCP/" + VERSION;
export const API_BASE_URL = "https://api.kallyai.com/v1";
export const CHARACTER_LIMIT = 25000;

export enum ResponseFormat {
  MARKDOWN = "markdown",
  JSON = "json"
}

export enum TaskCategory {
  RESTAURANT = "restaurant",
  CLINIC = "clinic",
  HOTEL = "hotel",
  GENERAL = "general"
}

export enum CallStatus {
  SUCCESS = "success",
  NO_ANSWER = "no_answer",
  BUSY = "busy",
  FAILED = "failed",
  VOICEMAIL = "voicemail",
  CANCELLED = "cancelled"
}

export enum Language {
  EN = "en",
  ES = "es"
}
