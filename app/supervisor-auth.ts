import { env } from "cloudflare:workers";

const COOKIE = "__Host-haradi_supervisor";
const enc = new TextEncoder();
const hex = (bytes:Uint8Array) => Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");

export async function sha256(value:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value))))}
export async function passwordHash(password:string,salt:string){
  const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:210000,hash:"SHA-256"},key,256)));
}
export function randomToken(){const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);return hex(bytes)}
export function sameOrigin(request:Request){const origin=request.headers.get("origin");return Boolean(origin && origin===new URL(request.url).origin)}
export async function supervisorExists(){return Boolean(await env.DB.prepare("SELECT id FROM supervisor WHERE id=1").first())}
export async function isSupervisor(request:Request){
  return hasSupervisorCookie(request.headers.get("cookie"));
}
export async function hasSupervisorCookie(cookie:string|null){
  const token=cookie?.split(";").map(x=>x.trim()).find(x=>x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length+1);
  if(!token||!/^[a-f0-9]{64}$/.test(token))return false;
  const hash=await sha256(token);
  return Boolean(await env.DB.prepare("SELECT 1 FROM supervisor_sessions WHERE token_hash=? AND expires_at > ?").bind(hash,new Date().toISOString()).first());
}
export function sessionCookie(token:string){return `${COOKIE}=${token}; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax`}
export function clearSessionCookie(){return `${COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`}
export async function newSession(){
  const token=randomToken(),expires=new Date(Date.now()+30*24*60*60*1000).toISOString();
  await env.DB.prepare("INSERT INTO supervisor_sessions(token_hash,expires_at) VALUES(?,?)").bind(await sha256(token),expires).run();
  return token;
}
export async function revokeSession(request:Request){
  const token=request.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length+1);
  if(token&&/^[a-f0-9]{64}$/.test(token))await env.DB.prepare("DELETE FROM supervisor_sessions WHERE token_hash=?").bind(await sha256(token)).run();
}
