import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { loadEnv } from "@clawtrade/config";

export interface StructuredLlmProvider {
  generateJson<T>(prompt: string): Promise<T>;
}

export class OpenAiProvider implements StructuredLlmProvider {
  private readonly client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  async generateJson<T>(prompt: string): Promise<T> {
    const response = await this.client.responses.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
      input: `${prompt}\nReturn strict JSON only.`
    });
    const text = response.output_text;
    return JSON.parse(text) as T;
  }
}

export class AnthropicProvider implements StructuredLlmProvider {
  private readonly client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  async generateJson<T>(prompt: string): Promise<T> {
    const response = await this.client.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest",
      max_tokens: 1024,
      messages: [{ role: "user", content: `${prompt}\nReturn strict JSON only.` }]
    });
    const content = response.content[0];
    if (content?.type !== "text") {
      throw new Error("anthropic response did not include text");
    }
    return JSON.parse(content.text) as T;
  }
}

export function getProvider(): StructuredLlmProvider {
  const env = loadEnv();
  return env.DEFAULT_LLM_PROVIDER === "anthropic" ? new AnthropicProvider() : new OpenAiProvider();
}
