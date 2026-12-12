"use client";
import {useState} from "react";

const labels:Record<string,{title:string;description:string}>={
  pending:{title:"طلبك قيد المراجعة",description:"ستراجع اللجنة البطاقة وأهلية المشاركة. احتفظ برقم الطلب وارجع إلى هذه الصفحة لاحقًا."},
  approved:{title:"تم قبول مشاركتك",description:"اعتمدت اللجنة مشاركتك. ستظهر الفرق بعد إغلاق التسجيل وإجراء القرعة، وتُجمع الرسوم بعد توزيع اللاعبين."},
  rejected:{title:"لم يُقبل طلب المشاركة",description:"لم تعتمد اللجنة الطلب بعد مراجعة شروط البطولة. يمكنك التواصل مع المنظم إذا أردت الاستفسار عن القرار."},
};
export default function StatusLookup(){
  const [message,setMessage]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  async function check(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage("");setStatus("");
    const data=new FormData(e.currentTarget);
    try{
      const r=await fetch("/api/status",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:data.get("phone"),reference:data.get("reference")})});
      const result=await r.json() as {status?:string;message?:string};
      if(!r.ok){setMessage(result.message||"تعذّر التحقق من الطلب.");return}
      setStatus(result.status||"pending");
    }catch{setMessage("تعذّر الاتصال. حاول لاحقًا.")}finally{setBusy(false)}
  }
  return <div className="panel status-panel"><span className="panel-kicker">متابعة خاصة للاعب</span><h3>اعرف قرار اللجنة بشأن طلبك</h3>
    <p className="muted">أدخل رقم الطلب الذي ظهر بعد التسجيل ورقم الهاتف نفسه. لا تظهر صورة البطاقة أو بيانات الاتصال في هذه الصفحة.</p>
    <form onSubmit={check}><label>رقم الطلب<input name="reference" required minLength={8} maxLength={8} pattern="[A-Fa-f0-9]{8}" placeholder="مثال: A1B2C3D4" autoCapitalize="characters" dir="ltr"/></label><label>رقم الهاتف<input name="phone" required inputMode="tel" pattern="(?:\+?968)?[279][0-9]{7}" placeholder="9xxxxxxx" dir="ltr"/></label><button className="primary" disabled={busy}>{busy?"جارٍ التحقق...":"تحقق من حالة الطلب"}</button></form>
    {status&&labels[status]&&<div className={`status-result ${status}`} role="status"><strong>{labels[status].title}</strong><p>{labels[status].description}</p></div>}
    {message&&<p className="form-message status-error" role="alert">{message}</p>}
  </div>;
}
