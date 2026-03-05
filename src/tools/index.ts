export interface Tool {
  name: string;
  description: string;
  parameters: any;
  execute: (args: any) => Promise<string>;
}

import { getCurrentTimeTool } from "./getCurrentTime.js";

// Registrar todas las herramientas disponibles
export const tools: Tool[] = [getCurrentTimeTool];

// Obtener formato compatible con OpenAI (Groq / OpenRouter lo usan)
export const getToolsSchema = () => {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
};

// Función para ejecutar una herramienta y capturar el resultado
export async function executeTool(
  name: string,
  argsString: string,
): Promise<string> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) {
    return `Error: La herramienta "${name}" no existe.`;
  }

  try {
    const args = JSON.parse(argsString);
    console.log(`🔧 Ejecutando herramienta [${name}] con argumentos:`, args);
    const result = await tool.execute(args);
    return result;
  } catch (error: any) {
    console.error(`❌ Error ejecutando herramienta ${name}:`, error);
    return `Error interno al ejecutar la herramienta: ${error.message}`;
  }
}
