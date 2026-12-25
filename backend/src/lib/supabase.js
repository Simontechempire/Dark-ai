import {createClient} from "@supabase/supabase-js";
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
export const db=url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
export async function requireUser(req,res,next){
 try{
  const token=(req.headers.authorization||"").replace(/^Bearer\\s+/i,"");
  if(!token||!url||!process.env.SUPABASE_ANON_KEY)return res.status(401).json({error:"Please sign in to continue."});
  const auth=createClient(url,process.env.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user)return res.status(401).json({error:"Your session is invalid. Sign in again."});
  req.user=data.user;next();
 }catch{return res.status(401).json({error:"Authentication failed."});}
}
