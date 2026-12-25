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

    const db = req.db;
    if (!db) return res.status(503).json({ error: "Supabase is not configured." });

    const { provider, conversationId, messages } = parsed.data;
    const last = [...messages].reverse().find(m => m.role === "user");
    if (!last) return res.status(400).json({ error: "A user message is required." });

    const safety = checkPrompt(last.content);
    if (!safety.allowed) return res.status(403).json({ error: safety.message });

    let id = conversationId || null;
    if (id) {
      const { data, error } = await db.from("conversations")
        .select("id").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: "Conversation not found." });
    } else {
      const { data, error } = await db.from("conversations")
        .insert({ user_id: req.user.id, title: last.content.slice(0, 72) })
        .select("id").single();
      if (error) throw error;
      id = data.id;
    }

    const answer = await generateReply({ provider, messages });
    const { error: saveError } = await db.from("messages").insert([
      { conversation_id: id, user_id: req.user.id, role: "user", content: last.content },
      { conversation_id: id, user_id: req.user.id, role: "assistant", content: answer }
    ]);
    if (saveError) throw saveError;

    await db.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", id);
    return res.json({ conversationId: id, message: { role: "assistant", content: answer }, provider });
  } catch (error) {
    return next(error);
  }
});
