// ─── GET /api/test-telegram ──────────────────────────────────────────────────
// Sends a test Telegram message to verify the bot is configured correctly.
// Protected by a secret query param to avoid public abuse.
//
// Usage:
//   https://your-domain.com/api/test-telegram?secret=YOUR_TEST_SECRET
//
// Add TELEGRAM_TEST_SECRET to Cloudflare env vars (any string you choose).

import { notifyOwnerTelegram } from "../../lib/notify";

export const onRequestGet = async (context: any) => {
  const url = new URL(context.request.url);
  const secret = url.searchParams.get("secret");

  const expectedSecret = context.env.TELEGRAM_TEST_SECRET;
  if (!expectedSecret || secret !== expectedSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const message = [
    "✅ <b>Telegram bot is working!</b>",
    "",
    "🍽️ Bhagi's Kitchen notification system is live.",
    `⏰ Tested at: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
  ].join("\n");

  await notifyOwnerTelegram(message, context.env);

  return Response.json({
    ok: true,
    message: "Test message sent. Check your Telegram.",
    botToken: context.env.TELEGRAM_BOT_TOKEN ? "✅ set" : "❌ missing",
    chatId: context.env.TELEGRAM_CHAT_ID ? "✅ set" : "❌ missing",
  });
};
