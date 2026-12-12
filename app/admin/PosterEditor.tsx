"use client";
import {useState} from "react";
import {PosterArtwork} from "../Poster";
import {PosterBox,PosterData,posterStages,posterTemplates,readPoster} from "../poster-config";

type Props={settings:Record<string,string>;save:(body:Record<string,unknown>)=>Promise<void>};
export default function PosterEditor({settings,save}:Props){
  const [draft,setDraft]=useState<PosterData>(()=>readPoster(settings)),[saving,setSaving]=useState(false);
  const field=(key:Exclude<keyof PosterData,"boxes">,value:string)=>setDraft(p=>({...p,[key]:value}));
  const box=(index:number,key:keyof PosterBox,value:string)=>setDraft(p=>({...p,boxes:p.boxes.map((item,i)=>i===index?{...item,[key]:value}:item)}));
  const move=(index:number,step:number)=>setDraft(p=>{const boxes=[...p.boxes];[boxes[index],boxes[index+step]]=[boxes[index+step],boxes[index]];return {...p,boxes}});
  async function submit(e:React.FormEvent){e.preventDefault();setSaving(true);try{await save({action:"poster",...draft})}finally{setSaving(false)}}
  return <section className="panel poster-editor" id="poster-editor"><span className="panel-kicker">بوستر البطولة المتجدد</span><h2>محرر البوستر</h2><p className="muted">اختر المرحلة، وحرّر النصوص والمربعات، ثم احفظ لتنشر التغيير فورًا في صفحة البوستر. زر القالب يضع عبارات مقترحة ويمكنك تعديلها قبل النشر.</p>
    <div className="poster-editor-layout"><form onSubmit={submit}>
      <label>مرحلة البطولة<select value={draft.stage} onChange={e=>field("stage",e.target.value)}>{posterStages.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <div className="poster-editor-buttons"><button type="button" onClick={()=>setDraft(posterTemplates[draft.stage])}>تطبيق عبارات المرحلة المقترحة</button></div>
      <label>العنوان الرئيسي<input required maxLength={52} value={draft.heading} onChange={e=>field("heading",e.target.value)}/></label>
      <label>العبارة أسفل العنوان<textarea rows={2} maxLength={110} value={draft.subheading} onChange={e=>field("subheading",e.target.value)}/></label>
      <label>الإعلان أسفل المربعات<input maxLength={75} value={draft.note} onChange={e=>field("note",e.target.value)}/></label>
      <label>السطر الختامي<input maxLength={75} value={draft.footer} onChange={e=>field("footer",e.target.value)}/></label>
      <h3>مربعات المعلومات ({draft.boxes.length} من ٤)</h3>
      {draft.boxes.map((item,index)=><div className="poster-box-editor" key={index}><h3>مربع {index+1}</h3><label>العنوان<input required maxLength={45} value={item.title} onChange={e=>box(index,"title",e.target.value)}/></label><label>التفاصيل<textarea required rows={2} maxLength={90} value={item.body} onChange={e=>box(index,"body",e.target.value)}/></label><div className="poster-box-tools"><button type="button" disabled={index===0} onClick={()=>move(index,-1)}>نقل لأعلى</button><button type="button" disabled={index===draft.boxes.length-1} onClick={()=>move(index,1)}>نقل لأسفل</button><button type="button" onClick={()=>setDraft(p=>({...p,boxes:p.boxes.filter((_,i)=>i!==index)}))}>إزالة المربع</button></div></div>)}
      <div className="poster-editor-buttons"><button type="button" disabled={draft.boxes.length>=4} onClick={()=>setDraft(p=>({...p,boxes:[...p.boxes,{title:"عنوان جديد",body:"اكتب تفاصيل الإعلان هنا"}]}))}>+ إضافة مربع</button><button className="primary" type="submit" disabled={saving}>{saving?"جارٍ النشر...":"حفظ ونشر البوستر"}</button><a href="/?tab=poster" target="_blank" rel="noopener noreferrer">فتح البوستر المنشور</a></div>
    </form><div className="poster-preview"><PosterArtwork poster={draft}/></div></div>
  </section>;
}
