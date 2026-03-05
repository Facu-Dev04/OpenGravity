import { env } from "./config/env.js";
import { bot } from "./bot/telegram.js";

async function bootstrap() {
  console.log("🚀 Iniciando OpenGravity...");
  console.log(`📦 Ruta de la base de datos: ${env.DB_PATH}`);
  console.log(
    `🔑 Múltiples IDs en la Whitelist: ${env.TELEGRAM_ALLOWED_USER_IDS.join(", ")}`,
  );

  try {
    // Verificar conexión bot antes de iniciar
    await bot.api.getMe().then((me) => {
      console.log(`🤖 Bot conectado exitosamente como @${me.username}`);
    });

    console.log(
      "✅ OpenGravity está escuchando mensajes. Presiona Ctrl+C para detener.",
    );

    // Iniciar long polling
    await bot.start({
      onStart: (botInfo) => {
        console.log(`📡 Escuchando... userId: ${botInfo.id}`);
      },
    });
  } catch (error) {
    console.error("❌ Error fatal al iniciar el bot:", error);
    process.exit(1);
  }
}

// Escuchar señales del sistema operativo para cerrado graceful
process.once("SIGINT", () => {
  console.log("🛑 Apagando...");
  bot.stop();
});
process.once("SIGTERM", () => {
  console.log("🛑 Apagando...");
  bot.stop();
});

bootstrap();
