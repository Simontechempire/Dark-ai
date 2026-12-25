import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "../lib/safety.js";
export async function generateReply({provider,messages}){
 const history=messages.slice(-24);
 if(provider==="groq"){
  if(!process.env.GROQ_API_KEY)throw Object.assign(new Error("Groq is not configured on the server."),{status:503});
  const client=new Groq({apiKey:process.env.GROQ_API_KEY});
  const mapped=history.map(m=>({role:m.role,content:m.images?.length?[{type:"text",text:m.content||"Describe these images."},...m.images.map(url=>({type:"image_url",image_url:{url}}))]:m.content}));
  const response=await client.chat.completions.create({model:history.some(m=>m.images?.length)?(process.env.GROQ_VISION_MODEL||"meta-llama/llama-4-scout-17b-16e-instruct"):(process.env.GROQ_MODEL||"openai/gpt-oss-120b"),messages:[{role:"system",content:SYSTEM_PROMPT},...mapped],temperature:0.7,max_completion_tokens:4096});
  return response.choices?.[0]?.message?.content||"No response generated.";
 }
 if(provider==="gemini"){
  if(!process.env.GEMINI_API_KEY)throw Object.assign(new Error("Gemini is not configured on the server."),{status:503});
  const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  const contents=history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content||"Describe these images."},...(m.images||[]).map(data=>{const match=data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);if(!match)throw Object.assign(new Error("Invalid image attachment."),{status:400});return{inlineData:{mimeType:match[1],data:match[2]}};})]}));
  const response=await ai.models.generateContent({model:process.env.GEMINI_MODEL||"gemini-2.5-flash",contents,config:{systemInstruction:SYSTEM_PROMPT,maxOutputTokens:4096,temperature:0.7}});return response.text||"No response generated.";
 }
 throw Object.assign(new Error("Choose Groq or Gemini."),{status:400});
}
