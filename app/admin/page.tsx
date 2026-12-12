import { env } from "cloudflare:workers";
import { headers } from "next/headers";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { hasSupervisorCookie, supervisorExists } from "../supervisor-auth";
import AdminClient from "./AdminClient";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function AdminPage(){
  const h=await headers();
  if(await hasSupervisorCookie(h.get("cookie")))return <AdminClient/>;
  if(await supervisorExists())return <LoginClient mode="login"/>;
  const user=await getChatGPTUser();
  if(!user) return <main className="admin"><div className="panel login"><h1>إعداد حساب المشرف</h1><p>لتأمين إعداد الحساب لأول مرة، سجّل الدخول بحساب مالك البطولة. بعد ذلك تختار اسم المستخدم وكلمة المرور الخاصة بالمشرف.</p><a className="primary" href={chatGPTSignInPath("/admin")} target="_top">دخول المالك للإعداد</a><p className="muted">إذا توقفت صفحة تسجيل ChatGPT على الهاتف، افتح الرابط البديل في Safari مباشرة، وبنفس طريقة دخولك إلى حساب ChatGPT. ستُنشئ حساب المشرف مرة واحدة، ثم تدخل به من الدومين الخاص.</p><a className="setup-alternative" href="https://al-haradi-veterans-cup-2.turki-k69.chatgpt.site/admin" target="_top">فتح إعداد المشرف عبر الرابط البديل</a></div></main>;
  if(!env.ADMIN_EMAIL||user.email.toLowerCase()!==env.ADMIN_EMAIL.toLowerCase()) return <main className="admin"><div className="panel login"><h1>إدارة البطولة</h1><p>هذا الحساب غير مخوّل بإنشاء حساب المشرف.</p><a href="/">العودة إلى البطولة</a></div></main>;
  return <LoginClient mode="setup"/>;
}
