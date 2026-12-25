import { Router } from "express";
import { requireUser } from "../lib/supabase.js";

export const historyRouter = Router();
historyRouter.use(requireUser);

historyRouter.get("/", async (req, res, next) => {
  try {
    const { data, error } = await req.db.from("conversations")
      .select("id,title,created_at,updated_at")
      .order("updated_at", { ascending: false }).limit(100);
    if (error) throw error;
    return res.json({ conversations: data || [] });
  } catch (error) { return next(error); }
});

historyRouter.get("/:id", async (req, res, next) => {
  try {
    const { data: conversation, error } = await req.db.from("conversations")
      .select("id,title").eq("id", req.params.id).maybeSingle();
    if (error) throw error;
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });

    const { data, error: messageError } = await req.db.from("messages")
      .select("role,content,created_at").eq("conversation_id", conversation.id)
      .order("created_at");
    if (messageError) throw messageError;
    return res.json({ conversation, messages: data || [] });
  } catch (error) { return next(error); }
});

historyRouter.delete("/:id", async (req, res, next) => {
  try {
    const { error } = await req.db.from("conversations").delete().eq("id", req.params.id);
    if (error) throw error;
    return res.json({ deleted: true });
  } catch (error) { return next(error); }
});
