import { Bot } from "grammy";
import { env } from "../config/env.js";
import { processUserMessage } from "../agent/loop.js";
import { memory } from "../memory/db.js";

if (!env.TELEGRAM_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN.includes("SUTITUYE")) {
  console.error("❌ Token de bot de Telegram no válido o sin configurar.");
  process.exit(1);
}

export const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

// Middleware visual: mostrar que está escribiendo
bot.use(async (ctx, next) => {
  if (ctx.message || ctx.callbackQuery) {
    try {
      await ctx.replyWithChatAction("typing");
    } catch (e) {}
  }
  await next();
});

// Middleware de Whitelist
bot.use(async (ctx, next) => {
  const userId = ctx.from?.id;
  if (!userId) return;

  if (!env.TELEGRAM_ALLOWED_USER_IDS.includes(userId)) {
    console.warn(
      `⚠️ Intento de acceso no autorizado del usuario ID: ${userId}`,
    );
    // Opcionalmente podemos ignorarlos o responder
    // await ctx.reply("Acceso denegado. No estás en la lista blanca de OpenGravity.");
    return; // Detiene la ejecución aquí
  }

  await next();
});

// Comandos básicos
bot.command("start", async (ctx) => {
  await ctx.reply(
    "¡Hola! Soy OpenGravity, tu agente personal. ¿En qué puedo ayudarte?",
  );
});

// Comando para borrar memoria
bot.command("clear", async (ctx) => {
  const userId = ctx.from?.id;
  if (userId) {
    memory.clearHistory(userId);
    await ctx.reply("Memoria borrada. ¡Empezemos desde cero!");
  }
});

// Manejo de mensajes normales (Agent Loop)
bot.on("message:text", async (ctx) => {
  const userId = ctx.from.id;
  const userMessage = ctx.message.text;

  try {
    const reply = await processUserMessage(userId, userMessage);
    await ctx.reply(reply);
  } catch (error: any) {
    console.error("❌ Error procesando mensaje de usuario:", error);
    await ctx.reply(
      "Ups, encontré un error procesando tu mensaje: " + error.message,
    );
  }
});

// Configuración de errores globales  del bot
bot.catch((err) => {
  const ctx = err.ctx;
  console.error(`Error handling update ${ctx.update.update_id}:`, err.error);
});
