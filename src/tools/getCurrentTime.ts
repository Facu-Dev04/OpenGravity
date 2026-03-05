import type { Tool } from "./index.js";

export const getCurrentTimeTool: Tool = {
  name: "get_current_time",
  description: "Obtiene la fecha y hora actual exacta del sistema local.",
  parameters: {
    type: "object",
    properties: {
      timezone: {
        type: "string",
        description:
          "La zona horaria (ejemplo: America/Argentina/Buenos_Aires). Si no se provee, devuelve la local por defecto.",
      },
    },
    required: [],
  },
  execute: async (args: { timezone?: string }) => {
    try {
      const now = new Date();
      if (args.timezone) {
        return now.toLocaleString("es-ES", { timeZone: args.timezone });
      }
      return now.toLocaleString("es-ES");
    } catch (e: any) {
      return `Error obteniendo hora: ${e.message}`;
    }
  },
};
