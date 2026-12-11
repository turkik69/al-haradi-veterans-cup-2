"use client";
import { useState } from "react";
import "./admin.css";

export default function LoginClient({mode}:{mode:"setup"|"login"}){
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");setBusy(true);
    const form=new FormData(event.currentTarget);
    try{
      const r=await fetch("/api/supervisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:mode,username:form.get("username"),password:form.get("password"),confirm:form.get("confirm")})});
      const result=await r.json() as {message?:string};
      if(!r.ok){setMessage(result.message||"تعذّر الدخول.");return}
      window.location.assign("/admin");
    }catch{setMessage("تعذّر الاتصال، حاول لاحقًا.")}finally{setBusy(false)}
  }
  return <main className="admin supervisor-login"><a href="/">العودة إلى البطولة</a><div className="panel login"><span className="panel-kicker">لجنة البطولة</span><h1>{mode==="setup"?"إنشاء حساب المشرف":"دخول المشرف"}</h1><p className="muted">{mode==="setup"?"أنشئ اسم المستخدم وكلمة المرور مرة واحدة. سيُستخدمان لاحقًا لإدارة التسجيل والقرعة والمباريات.":"أدخل بيانات المشرف للاطلاع على طلبات التسجيل وإجراء القرعة."}</p><form onSubmit={submit}><label>اسم المستخدم<input name="username" required minLength={4} maxLength={32} autoComplete="username" placeholder="مثال: haradi_admin" dir="ltr"/></label><label>كلمة المرور<input name="password" required type="password" minLength={mode==="setup"?12:1} autoComplete={mode==="setup"?"new-password":"current-password"} placeholder={mode==="setup"?"١٢ حرفًا على الأقل":"كلمة المرور"} dir="ltr"/></label>{mode==="setup"&&<label>تأكيد كلمة المرور<input name="confirm" required type="password" minLength={12} autoComplete="new-password" placeholder="أعد إدخال كلمة المرور" dir="ltr"/></label>}<button className="primary" disabled={busy}>{busy?"جارٍ التحقق...":mode==="setup"?"إنشاء حساب المشرف":"دخول لوحة الإشراف"}</button>{message&&<p className="admin-error" role="alert">{message}</p>}</form></div></main>;
}
