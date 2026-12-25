import Groq from "groq-sdk";
import {GoogleGenAI} from "@google/genai";
import {SYSTEM_PROMPT} from "../lib/safety.js";
export async function generateReply({provider,messages}){
 const history=messages.slice(-24).map(m=>({role:m.role,content:m.content}));
 if(provider==="groq"){
  if(!process.env.GROQ_API_KEY)throw Object.assign(new Error("Groq is not configured on the server."),{status:503});
  const client=new Groq({apiKey:process.env.GROQ_API_KEY});
  const r=await client.chat.completions.create({model:process.env.GROQ_MODEL||"llama-3.3-70b-versatile",messages:[{role:"system",content:SYSTEM_PROMPT},...history],temperature:.7,max_tokens:4096});
  return r.choices?.[0]?.message?.content||"No response generated.";
 }
 if(provider==="gemini"){
  if(!process.env.GEMINI_API_KEY)throw Object.assign(new Error("Gemini is not configured on the server."),{status:503});
  const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  const contents=history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
  const r=await ai.models.generateContent({model:process.env.GEMINI_MODEL||"gemini-2.5-flash",contents,config:{systemInstruction:SYSTEM_PROMPT,maxOutputTokens:4096,temperature:.7}});
  return r.text||"No response generated.";
 }
 throw Object.assign(new Error("Choose Groq or Gemini."),{status:400});
}
