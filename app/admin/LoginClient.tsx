"use client";
import { useEffect, useRef, useState } from "react";
import "./admin.css";

export default function LoginClient({mode}:{mode:"setup"|"login"}){
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const nativeSubmit=useRef(false);
  useEffect(()=>{const error=new URLSearchParams(window.location.search).get("setup_error");if(error)setMessage(error)},[]);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    if(nativeSubmit.current)return;
    event.preventDefault();setMessage("");setBusy(true);
    const form=new FormData(event.currentTarget);
    try{
      const r=await fetch("/api/supervisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:mode,username:form.get("username"),password:form.get("password"),confirm:form.get("confirm")})});
      const raw=await r.text();
      let result:{message?:string}={};try{result=JSON.parse(raw)}catch{}
      if(!r.ok){setMessage(result.message||`تعذّر إكمال الطلب من الخادم (رمز ${r.status}). استخدم طريقة الإرسال البديلة أدناه.`);return}
      if(!raw.startsWith("{")){setMessage("استجابة غير متوقعة من الخادم. استخدم طريقة الإرسال البديلة أدناه.");return}
      window.location.assign("/admin");
    }catch{setMessage("لم يصل طلب الإنشاء من هذا المتصفح. استخدم طريقة الإرسال البديلة أدناه.")}finally{setBusy(false)}
  }
  return <main className="admin supervisor-login"><a href="/">العودة إلى البطولة</a><div className="panel login"><span className="panel-kicker">لجنة البطولة</span><h1>{mode==="setup"?"إنشاء حساب المشرف":"دخول المشرف"}</h1><p className="muted">{mode==="setup"?"أنشئ اسم المستخدم وكلمة المرور مرة واحدة. سيُستخدمان لاحقًا لإدارة التسجيل والقرعة والمباريات.":"أدخل بيانات المشرف للاطلاع على طلبات التسجيل وإجراء القرعة."}</p><form method="post" action="/api/supervisor?native=1" onSubmit={submit}><input type="hidden" name="action" value={mode}/><label>اسم المستخدم<input name="username" required minLength={4} maxLength={32} autoComplete="username" placeholder="مثال: haradi_admin" dir="ltr"/></label><label>كلمة المرور<input name="password" required type="password" minLength={mode==="setup"?8:1} autoComplete={mode==="setup"?"new-password":"current-password"} placeholder={mode==="setup"?"٨ أحرف على الأقل":"كلمة المرور"} dir="ltr"/></label>{mode==="setup"&&<label>تأكيد كلمة المرور<input name="confirm" required type="password" minLength={8} autoComplete="new-password" placeholder="أعد إدخال كلمة المرور" dir="ltr"/></label>}<button className="primary" disabled={busy}>{busy?"جارٍ التحقق...":mode==="setup"?"إنشاء حساب المشرف":"دخول لوحة الإشراف"}</button><button type="submit" className="native-submit" onClick={()=>{nativeSubmit.current=true}}>الإرسال المباشر إذا تعذّر الاتصال</button>{message&&<p className="admin-error" role="alert">{message}</p>}</form></div></main>;
}
