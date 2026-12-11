import { env } from "cloudflare:workers";
import { isSupervisor } from "../../../supervisor-auth";

export async function GET(request:Request) {
  if(!await isSupervisor(request)) return new Response(null,{status:401});
  const url=new URL(request.url), id=url.searchParams.get("id")||"";
  const player=await env.DB.prepare("SELECT card_key,proof_key FROM players WHERE id = ?").bind(id).first<{card_key:string;proof_key:string|null}>();
  if(!player) return new Response(null,{status:404});
  const file=await env.BUCKET.get(url.searchParams.get("kind")==="proof" ? player.proof_key||"" : player.card_key);
  if(!file) return new Response(null,{status:404});
  return new Response(file.body,{headers:{"Content-Type":file.httpMetadata?.contentType||"image/jpeg","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
}
