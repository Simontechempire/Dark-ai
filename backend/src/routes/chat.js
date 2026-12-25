import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../lib/supabase.js";
import { checkPrompt } from "../lib/safety.js";
import { generateReply } from "../services/ai.js";

export const chatRouter = Router();
const schema = z.object({
  provider: z.enum(["groq", "gemini"]).default("groq"),
  conversationId: z.string().uuid().nullable().optional(),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(Number(process.env.MAX_MESSAGE_CHARS || 12000))
  })).min(1).max(24)
});

chatRouter.post("/", requireUser, async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid chat request." });

    const { provider, messages } = parsed.data;
    const last = [...messages].reverse().find(m => m.role === "user");
    if (!last) return res.status(400).json({ error: "A user message is required." });

    const safety = checkPrompt(last.content);
    if (!safety.allowed) return res.status(403).json({ error: safety.message });

    // AI replies do not depend on the optional chat-history tables.
    const answer = await generateReply({ provider, messages });
    let conversationId = null;

    // Save history when the SQL schema has been installed. If it has not,
    // keep chat working and return the answer without persistent history.
    if (req.db) {
      try {
        const { data: conversation, error: createError } = await req.db
          .from("conversations")
          .insert({ user_id: req.user.id, title: last.content.slice(0, 72) })
          .select("id").single();
        if (createError) throw createError;
        conversationId = conversation.id;

        const { error: saveError } = await req.db.from("messages").insert([
          { conversation_id: conversationId, user_id: req.user.id, role: "user", content: last.content },
          { conversation_id: conversationId, user_id: req.user.id, role: "assistant", content: answer }
        ]);
        if (saveError) throw saveError;
        await req.db.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
      } catch (storageError) {
        console.warn("DARK AI: chat history was not saved. Run database/schema.sql to enable history.", storageError.message);
        conversationId = null;
      }
    }

    return res.json({ conversationId, message: { role: "assistant", content: answer }, provider });
  } catch (error) {
    return next(error);
  }
});
