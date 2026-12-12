"use client";
import { useState } from "react";
import "./admin.css";

const toHex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
async function makeProof(password:string,salt:string){
  const bytes=Uint8Array.from(salt.match(/.{2}/g)!.map(part=>parseInt(part,16)));
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  return toHex(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:bytes,iterations:210000,hash:"SHA-256"},key,256)));
}

export default function LoginClient({mode}:{mode:"setup"|"login"}){
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");setBusy(true);
    const form=new FormData(event.currentTarget),password=String(form.get("password")||"");
    try{
      if(mode==="setup"&&(password.length<8||password.length>128||password!==form.get("confirm"))){setMessage("تحقق من كلمة المرور وتأكيدها؛ يلزم ٨ أحرف على الأقل.");return}
      const challenge=await fetch("/api/supervisor",{cache:"no-store"});
      if(!challenge.ok)throw new Error(`تعذّر بدء التحقق (رمز ${challenge.status}).`);
      const state=await challenge.json() as {clientSalt:string|null;setupRequired:boolean};
      if(mode==="setup"&&!state.setupRequired){setMessage("حساب المشرف أُنشئ بالفعل. حدّث الصفحة وسجّل الدخول.");return}
      const clientSalt=mode==="setup"?toHex(crypto.getRandomValues(new Uint8Array(32))):state.clientSalt;
      if(!clientSalt||!/^[a-f0-9]{64}$/.test(clientSalt))throw new Error("تعذّر قراءة بيانات التحقق. حدّث الصفحة.");
      const proof=await makeProof(password,clientSalt);
      const response=await fetch("/api/supervisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:mode,username:form.get("username"),clientSalt,proof})});
      const raw=await response.text();let result:{message?:string}={};try{result=JSON.parse(raw)}catch{}
      if(!response.ok){setMessage(result.message||`تعذّر إكمال الطلب (رمز ${response.status}).`);return}
      window.location.assign("/admin");
    }catch(error){setMessage(error instanceof Error?error.message:"تعذّر الاتصال. حاول تحديث الصفحة.")}finally{setBusy(false)}
  }
  return <main className="admin supervisor-login"><a href="/">العودة إلى البطولة</a><div className="panel login"><span className="panel-kicker">لجنة البطولة</span><h1>{mode==="setup"?"إنشاء حساب المشرف":"دخول المشرف"}</h1><p className="muted">{mode==="setup"?"أنشئ اسم المستخدم وكلمة المرور مرة واحدة. سيُستخدمان لاحقًا لإدارة التسجيل والقرعة والمباريات.":"أدخل بيانات المشرف للاطلاع على طلبات التسجيل وإجراء القرعة."}</p><form onSubmit={submit}><label>اسم المستخدم<input name="username" required minLength={4} maxLength={32} autoComplete="username" placeholder="مثال: haradi_admin" dir="ltr"/></label><label>كلمة المرور<input name="password" required type="password" minLength={mode==="setup"?8:1} autoComplete={mode==="setup"?"new-password":"current-password"} placeholder={mode==="setup"?"٨ أحرف على الأقل":"كلمة المرور"} dir="ltr"/></label>{mode==="setup"&&<label>تأكيد كلمة المرور<input name="confirm" required type="password" minLength={8} autoComplete="new-password" placeholder="أعد إدخال كلمة المرور" dir="ltr"/></label>}<button className="primary" disabled={busy}>{busy?"جارٍ تأمين الحساب...":mode==="setup"?"إنشاء حساب المشرف":"دخول لوحة الإشراف"}</button>{message&&<p className="admin-error" role="alert">{message}</p>}</form></div></main>;
}
