import { env } from "cloudflare:workers";
import { clearSessionCookie,credentialHash,newSession,randomToken,revokeSession,sameOrigin,sessionCookie,supervisorExists } from "../../supervisor-auth";

const fail=(message:string,status=400)=>Response.json({message},{status,headers:{"Cache-Control":"no-store"}});
const hex64=(value:unknown):value is string=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
function equalHash(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}

export async function GET(){
  const row=await env.DB.prepare("SELECT password_salt FROM supervisor WHERE id=1").first<{password_salt:string}>();
  const clientSalt=row?.password_salt.split(":")[0]||null;
  return Response.json({setupRequired:!row,clientSalt},{headers:{"Cache-Control":"no-store"}});
}

export async function POST(request:Request){
  if(!sameOrigin(request))return fail("مصدر الطلب غير مصرح.",403);
  let data:Record<string,unknown>;
  try{data=await request.json()}catch{return fail("طلب غير صالح.")}
  const action=String(data.action||"");
  if(action==="logout"){
    await revokeSession(request);
    return Response.json({ok:true},{headers:{"Set-Cookie":clearSessionCookie(),"Cache-Control":"no-store"}});
  }
  const username=String(data.username||"").trim().toLowerCase();
  const proof=data.proof;
  if(!hex64(proof))return fail("تعذّر التحقق من كلمة المرور. حدّث الصفحة وحاول مجددًا.");
  if(action==="setup"){
    if(!env.ADMIN_EMAIL||!request.headers.get("oai-authenticated-user-id")||request.headers.get("oai-authenticated-user-email")?.toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())return fail("إنشاء حساب المشرف متاح لمالك البطولة فقط.",403);
    if(await supervisorExists())return fail("حساب المشرف أُنشئ مسبقًا.",409);
    if(!/^[a-z][a-z0-9_]{3,31}$/.test(username))return fail("اسم المستخدم من ٤ إلى ٣٢ حرفًا لاتينيًا أو رقمًا أو شرطة سفلية ويبدأ بحرف.");
    if(!hex64(data.clientSalt))return fail("ملح كلمة المرور غير صالح.");
    const serverSalt=randomToken();
    const hash=await credentialHash(proof,serverSalt);
    try{await env.DB.prepare("INSERT INTO supervisor(id,username,password_salt,password_hash,created_at) VALUES(1,?,?,?,?)").bind(username,`${data.clientSalt}:${serverSalt}`,hash,new Date().toISOString()).run()}catch{return fail("تعذّر حفظ حساب المشرف. تحقق من عدم إنشائه مسبقًا.",409)}
    try{return Response.json({ok:true},{headers:{"Set-Cookie":sessionCookie(await newSession()),"Cache-Control":"no-store"}})}catch{return fail("أُنشئ الحساب، لكن تعذّر فتح الجلسة. ادخل باسم المشرف وكلمة مروره.",503)}
  }
  if(action!=="login")return fail("عملية غير معروفة.");
  const supervisor=await env.DB.prepare("SELECT username,password_salt,password_hash,failed_attempts,locked_until FROM supervisor WHERE id=1").first<{username:string;password_salt:string;password_hash:string;failed_attempts:number;locked_until:string|null}>();
  if(!supervisor)return fail("أنشئ حساب المشرف أولًا.",403);
  if(supervisor.locked_until&&supervisor.locked_until>new Date().toISOString())return fail("محاولات كثيرة. حاول بعد ١٥ دقيقة.",429);
  const serverSalt=supervisor.password_salt.split(":")[1];
  if(!serverSalt)return fail("حساب المشرف يحتاج إلى مراجعة فنية.",503);
  const actual=await credentialHash(proof,serverSalt);
  if(username!==supervisor.username||!equalHash(actual,supervisor.password_hash)){
    const attempts=supervisor.failed_attempts+1;
    await env.DB.prepare("UPDATE supervisor SET failed_attempts=?,locked_until=? WHERE id=1").bind(attempts>=5?0:attempts,attempts>=5?new Date(Date.now()+15*60*1000).toISOString():null).run();
    return fail("اسم المستخدم أو كلمة المرور غير صحيحين.",401);
  }
  await env.DB.prepare("UPDATE supervisor SET failed_attempts=0,locked_until=NULL WHERE id=1").run();
  return Response.json({ok:true},{headers:{"Set-Cookie":sessionCookie(await newSession()),"Cache-Control":"no-store"}});
}
