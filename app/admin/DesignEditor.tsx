"use client";
import {useState} from "react";
import {designDefaults,textFields} from "../site-design";

type Props={settings:Record<string,string>;save:(body:Record<string,unknown>)=>Promise<void>};
export default function DesignEditor({settings,save}:Props){
  const [draft,setDraft]=useState<Record<string,string>>(()=>{
    const fields=Object.fromEntries(textFields.map(([key,,fallback])=>[key,settings[key]??fallback]));
    return {...fields,...designDefaults,...settings};
  });
  const [saving,setSaving]=useState(false);
  const change=(key:string,value:string)=>setDraft(current=>({...current,[key]:value}));
  const value=(key:string)=>draft[key]||textFields.find(field=>field[0]===key)?.[2]||"";
  const font=(key:string)=>draft[key]==="sans"?"Noto Arabic, sans-serif":"Naskh Title, serif";
  async function submit(e:React.FormEvent){
    e.preventDefault();setSaving(true);
    try{
      const keys=[...textFields.map(([key])=>key),...Object.keys(designDefaults)];
      await save({action:"site_design",...Object.fromEntries(keys.map(key=>[key,draft[key]??""]))});
    }finally{setSaving(false)}
  }
  return <section className="panel design-editor"><span className="panel-kicker">تحرير الواجهة العامة</span><h2>النصوص والخطوط والألوان</h2>
    <p className="muted">عدّل العناوين والنصوص المعروضة للزوار. تظهر المعاينة هنا فورًا؛ اضغط «حفظ ونشر التعديلات» لتظهر في موقع البطولة. أحجام العناوين تتكيف تلقائيًا مع الهاتف.</p>
    <div className="design-preview" style={{background:draft.design_navy,color:"#fff"}}>
      <span style={{color:draft.design_gold,fontFamily:font("design_body_font")}}>{value("hero_eyebrow")}</span>
      <div className="design-preview-title" style={{fontFamily:font("design_heading_font")}}>
        <small>{value("title_prefix")}</small><strong style={{fontSize:`clamp(48px, 9vw, ${draft.design_title_size}px)`}}>{value("title_sheikh")}</strong>
        <b style={{color:draft.design_gold}}>{value("title_edition")}</b>
      </div>
      <p style={{fontFamily:font("design_body_font"),fontSize:`${draft.design_body_size}px`}}>{value("hero_tagline")}</p>
      <span className="design-preview-button" style={{background:draft.design_red}}>{value("register_button")}</span>
    </div>
    <form onSubmit={submit}>
      <h3>الخطوط والمقاسات</h3><div className="design-grid">
        <label>خط العناوين<select value={draft.design_heading_font} onChange={e=>change("design_heading_font",e.target.value)}><option value="naskh">نسخ رسمي</option><option value="sans">عربي حديث</option></select></label>
        <label>خط النصوص<select value={draft.design_body_font} onChange={e=>change("design_body_font",e.target.value)}><option value="sans">عربي حديث</option><option value="naskh">نسخ رسمي</option></select></label>
        <label>حجم اسم الشيخ <output>{draft.design_title_size}px</output><input type="range" min="70" max="180" value={draft.design_title_size} onChange={e=>change("design_title_size",e.target.value)}/></label>
        <label>حجم عناوين الأقسام <output>{draft.design_heading_size}px</output><input type="range" min="24" max="52" value={draft.design_heading_size} onChange={e=>change("design_heading_size",e.target.value)}/></label>
        <label>حجم النص <output>{draft.design_body_size}px</output><input type="range" min="14" max="22" value={draft.design_body_size} onChange={e=>change("design_body_size",e.target.value)}/></label>
      </div>
      <h3>الألوان</h3><div className="design-grid color-grid">{([["design_navy","الخلفية الكحلية"],["design_red","اللون الأحمر"],["design_gold","اللون الذهبي"]] as const).map(([key,label])=><label key={key}>{label}<input type="color" value={draft[key]} onChange={e=>change(key,e.target.value)}/></label>)}</div>
      <h3>النصوص الظاهرة للزوار</h3><div className="design-grid">{textFields.map(([key,label])=><label key={key}>{label}{["hero_description","register_intro","registration_notice"].includes(key)?<textarea rows={3} maxLength={600} value={draft[key]??""} onChange={e=>change(key,e.target.value)}/>:<input maxLength={600} value={draft[key]??""} onChange={e=>change(key,e.target.value)}/>}</label>)}</div>
      <div className="design-actions"><button className="primary" type="submit" disabled={saving}>{saving?"جارٍ الحفظ...":"حفظ ونشر التعديلات"}</button><button type="button" onClick={()=>setDraft(current=>({...current,...designDefaults,...Object.fromEntries(textFields.map(([key,,fallback])=>[key,fallback]))}))}>استعادة المظهر والنصوص الافتراضية</button><a href="/" target="_blank" rel="noopener noreferrer">فتح الموقع للمعاينة</a></div>
    </form>
  </section>;
}
