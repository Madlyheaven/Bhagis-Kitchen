// ─── GET /api/test-telegram ──────────────────────────────────────────────────
// Sends a test Telegram message to verify the bot is configured correctly.
// Protected by the same bearer token as the admin API.
//
// Usage:
//   Cookie: a valid HttpOnly admin session

import { notifyOwnerTelegram } from "../../lib/notify";
import { isAdminRequest, unauthorizedResponse } from "../../lib/security";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!(await isAdminRequest(context.request, context.env))) {
    return unauthorizedResponse();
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
