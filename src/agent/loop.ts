import { memory } from "../memory/db.js";
import { chatCompletion, LLMMessage } from "./llm.js";
import { executeTool, getToolsSchema } from "../tools/index.js";

const SYSTEM_PROMPT = `Eres OpenGravity, un asistente personal de IA que se ejecuta localmente y se comunica exclusivamente por Telegram.
Tu deber es asistir al usuario de manera precisa y concisa.
Tienes acceso a herramientas para expandir tus capacidades. Si necesitas saber la hora actual, por ejemplo, usa la herramienta adecuada.
Nunca asumas el estado del mundo (fecha/hora, eventos recientes) sin consultarlo si tienes una herramienta para ello.`;

const MAX_ITERATIONS = 5;

export async function processUserMessage(
  userId: number,
  userMessage: string,
): Promise<string> {
  // 1. Guardar mensaje del usuario
  memory.addMessage(userId, "user", userMessage);

  // 2. Obtener historial con el mensaje recién agregado
  const history = memory.getHistory(userId);

  const messages: LLMMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
  ];

  let iteration = 0;
  let finalResponse = "";

  // 3. Bucle ReAct
  while (iteration < MAX_ITERATIONS) {
    iteration++;
    console.log(`🔄 Iteración ${iteration} de ${MAX_ITERATIONS}`);

    // Llamada al LLM
    const tools = getToolsSchema();
    const response = await chatCompletion(messages, tools);

    // Guardar la respuesta del asistente en el contexto temporal para seguir la cadena
    if (
      response.content &&
      (!response.toolCalls || response.toolCalls.length === 0)
    ) {
      messages.push({ role: "assistant", content: response.content });
      finalResponse = response.content;
    }

    // Verificar si el LLM decidió llamar a alguna herramienta
    if (response.toolCalls && response.toolCalls.length > 0) {
      // Agregar la llamada a la herramienta al historial exactamente como lo requiere OpenAI
      messages.push({
        role: "assistant",
        content: response.content || null,
        tool_calls: response.toolCalls,
      });

      for (const call of response.toolCalls) {
        if (call.type !== "function") continue;

        const result = await executeTool(
          call.function.name,
          call.function.arguments,
        );

        // Agregar resultado de la herramienta con el formato correcto type='tool'
        messages.push({
          role: "tool",
          content: result,
          tool_call_id: call.id,
          name: call.function.name,
        });
      }

      // Volver al bucle de LLM con los resultados de las herramientas
      continue;
    }

    // Si no hay herramientas llamadas y tenemos una respuesta de texto, terminamos el bucle.
    if (response.content) {
      break;
    }
  }

  if (iteration >= MAX_ITERATIONS && !finalResponse) {
    finalResponse =
      "He alcanzado mi límite de pensamientos internos sin dar una respuesta final.";
  }

  // 4. Guardar respuesta final en memoria
  memory.addMessage(userId, "assistant", finalResponse);

  return finalResponse;
}
