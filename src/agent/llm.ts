import { env } from "../config/env.js";

export interface LLMMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: any[];
  tool_call_id?: string;
  name?: string;
}

export interface LLMResponse {
  content: string | null;
  toolCalls?: Array<{
    id: string;
    type: "function";
    function: {
      name: string;
      arguments: string;
    };
  }>;
}

export async function chatCompletion(
  messages: LLMMessage[],
  tools?: any[],
): Promise<LLMResponse> {
  const isGemini = Boolean(
    (env.GROQ_API_KEY && env.GROQ_API_KEY.startsWith("AIza")) ||
    (process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.startsWith("AIza")),
  );
  const isGroq = Boolean(
    !isGemini &&
    env.GROQ_API_KEY &&
    env.GROQ_API_KEY.length > 0 &&
    !env.GROQ_API_KEY.includes("SUTITUYE"),
  );

  const apiUrl = isGemini
    ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    : isGroq
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://openrouter.ai/api/v1/chat/completions";

  const apiKey = isGemini
    ? process.env.GEMINI_API_KEY || env.GROQ_API_KEY
    : isGroq
      ? env.GROQ_API_KEY
      : env.OPENROUTER_API_KEY;
  const model = isGemini
    ? "gemini-2.0-flash"
    : isGroq
      ? "llama-3.3-70b-versatile"
      : env.OPENROUTER_MODEL;

  if (!apiKey || apiKey.includes("SUTITUYE")) {
    throw new Error("No se han configurado llaves API válidas.");
  }

  const payload: any = {
    model: model,
    messages,
    temperature: 0.7,
  };

  if (tools && tools.length > 0) {
    payload.tools = tools;
    payload.tool_choice = "auto";
  }

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(isGroq
          ? {}
          : {
              "HTTP-Referer": "https://github.com/opengravity",
              "X-Title": "OpenGravity",
            }),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`❌ Error del LLM (${res.status}):`, errorText);
      throw new Error(`Error LLM: ${res.statusText}`);
    }

    const data = (await res.json()) as any;
    const choice = data.choices[0];

    return {
      content: choice.message.content,
      toolCalls: choice.message.tool_calls,
    };
  } catch (error) {
    console.error("❌ Error general comunicándose con el LLM:", error);
    throw error;
  }
}
