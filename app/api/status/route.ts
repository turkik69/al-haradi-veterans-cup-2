import {env} from "cloudflare:workers";
import {sameOrigin} from "../../supervisor-auth";

export async function POST(request:Request){
  if(!sameOrigin(request))return Response.json({message:"طلب غير مصرح."},{status:403});
  let input:{phone?:unknown;reference?:unknown};
  try{input=await request.json()}catch{return Response.json({message:"بيانات غير صالحة."},{status:400})}
  const phone=String(input.phone||"").trim().replace(/^\+?968/,"");
  const reference=String(input.reference||"").trim().toUpperCase();
  if(!/^[279][0-9]{7}$/.test(phone)||!/^[A-F0-9]{8}$/.test(reference))
    return Response.json({message:"تحقق من رقم الهاتف ورقم الطلب."},{status:400});
  const player=await env.DB.prepare("SELECT status FROM players WHERE phone=? AND UPPER(SUBSTR(id,1,8))=?")
    .bind(phone,reference).first<{status:string}>();
  if(!player)return Response.json({message:"لم يُعثر على طلب بهذه البيانات. تحقق من الرقمين كما ظهرا عند التسجيل."},{status:404,headers:{"Cache-Control":"no-store"}});
  const status=["pending","approved","rejected"].includes(player.status)?player.status:"pending";
  return Response.json({status},{headers:{"Cache-Control":"no-store"}});
}
