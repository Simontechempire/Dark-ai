import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "../lib/safety.js";

export async function generateReply({ provider, messages }) {
  const history = messages.slice(-24).map(m => ({ role: m.role, content: m.content }));

  if (provider === "groq") {
    if (!process.env.GROQ_API_KEY) throw Object.assign(new Error("Groq is not configured on the server."), { status: 503 });
    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const response = await client.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
      temperature: 0.7,
      max_completion_tokens: 4096
    });
    return response.choices?.[0]?.message?.content || "No response generated.";
  }

  if (provider === "gemini") {
    if (!process.env.GEMINI_API_KEY) throw Object.assign(new Error("Gemini is not configured on the server."), { status: 503 });
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const contents = history.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents,
      config: { systemInstruction: SYSTEM_PROMPT, maxOutputTokens: 4096, temperature: 0.7 }
    });
    return response.text || "No response generated.";
  }

  throw Object.assign(new Error("Choose Groq or Gemini."), { status: 400 });
}
