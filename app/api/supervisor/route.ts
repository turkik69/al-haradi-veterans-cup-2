import { env } from "cloudflare:workers";
import { clearSessionCookie,newSession,passwordHash,randomToken,revokeSession,sameOrigin,sessionCookie,supervisorExists } from "../../supervisor-auth";

export async function POST(request:Request){
  const native=new URL(request.url).searchParams.get("native")==="1";
  const fail=(message:string,status=400)=>native
    ? Response.redirect(new URL(`/admin?setup_error=${encodeURIComponent(message)}`,request.url),303)
    : Response.json({message},{status,headers:{"Cache-Control":"no-store"}});
  if(!sameOrigin(request))return fail("مصدر الطلب غير مصرح.",403);
  let data:Record<string,unknown>;
  try{data=native?Object.fromEntries((await request.formData()).entries()):await request.json()}catch{return fail("طلب غير صالح")}
  const success=async()=>({headers:{"Set-Cookie":sessionCookie(await newSession()),"Cache-Control":"no-store"}});
  const action=String(data.action||"");
  if(action==="logout"){
    await revokeSession(request);
    return Response.json({ok:true},{headers:{"Set-Cookie":clearSessionCookie(),"Cache-Control":"no-store"}});
  }
  const username=String(data.username||"").trim().toLowerCase();
  const password=String(data.password||"");
  if(action==="setup"){
    if(!env.ADMIN_EMAIL||!request.headers.get("oai-authenticated-user-id")||request.headers.get("oai-authenticated-user-email")?.toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())return fail("إنشاء حساب المشرف متاح لمالك البطولة فقط.",403);
    if(await supervisorExists())return fail("حساب المشرف أُنشئ مسبقًا.",409);
    if(!/^[a-z][a-z0-9_]{3,31}$/.test(username))return fail("اسم المستخدم من ٤ إلى ٣٢ حرفًا لاتينيًا أو رقمًا أو شرطة سفلية ويبدأ بحرف.");
    if(password.length<8||password.length>128)return fail("اختر كلمة مرور من ٨ إلى ١٢٨ حرفًا.");
    if(password!==String(data.confirm||""))return fail("تأكيد كلمة المرور غير مطابق.");
    const salt=randomToken(),hash=await passwordHash(password,salt);
    try{await env.DB.prepare("INSERT INTO supervisor(id,username,password_salt,password_hash,created_at) VALUES(1,?,?,?,?)").bind(username,salt,hash,new Date().toISOString()).run()}catch{return fail("حساب المشرف أُنشئ مسبقًا.",409)}
    const options=await success();
    return native?new Response(null,{status:303,headers:{...options.headers,Location:new URL("/admin",request.url).toString()}}):Response.json({ok:true},options);
  }
  if(action!=="login")return fail("عملية غير معروفة.");
  const supervisor=await env.DB.prepare("SELECT username,password_salt,password_hash,failed_attempts,locked_until FROM supervisor WHERE id=1").first<{username:string;password_salt:string;password_hash:string;failed_attempts:number;locked_until:string|null}>();
  if(!supervisor)return fail("أنشئ حساب المشرف أولًا.",403);
  if(supervisor.locked_until&&supervisor.locked_until>new Date().toISOString())return fail("محاولات كثيرة. حاول بعد ١٥ دقيقة.",429);
  const actual=await passwordHash(password,supervisor.password_salt);
  if(username!==supervisor.username||actual!==supervisor.password_hash){
    const attempts=supervisor.failed_attempts+1;
    await env.DB.prepare("UPDATE supervisor SET failed_attempts=?,locked_until=? WHERE id=1").bind(attempts>=5?0:attempts,attempts>=5?new Date(Date.now()+15*60*1000).toISOString():null).run();
    return fail("اسم المستخدم أو كلمة المرور غير صحيحين.",401);
  }
  await env.DB.prepare("UPDATE supervisor SET failed_attempts=0,locked_until=NULL WHERE id=1").run();
  const options=await success();
  return native?new Response(null,{status:303,headers:{...options.headers,Location:new URL("/admin",request.url).toString()}}):Response.json({ok:true},options);
}
