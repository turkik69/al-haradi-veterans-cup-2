"use client";
import {useState} from "react";
import {PosterData,posterStages,readPoster} from "./poster-config";
import {downloadPoster} from "./poster-export";
import "./poster.css";

export function PosterArtwork({poster}:{poster:PosterData}){
  return <div className="cup-poster" dir="rtl" aria-label={`بوستر بطولة الشيخ الثانية: ${poster.heading}`}>
    <div className="cup-poster-top"><img src="/icon-192.png" alt="شعار البطولة"/><span>بطولة الشيخ الثانية</span></div>
    <div className="cup-poster-copy"><span className="cup-poster-stage">{posterStages.find(([key])=>key===poster.stage)?.[1]}</span><h2>{poster.heading}</h2><p>{poster.subheading}</p><i/></div>
    <div className="cup-poster-boxes">{poster.boxes.map((box,i)=><div className="cup-poster-box" key={i}><strong>{box.title}</strong><span>{box.body}</span></div>)}</div>
    <div className="cup-poster-bottom"><strong>{poster.note}</strong><div><span>{poster.footer}</span><img src="/nujum-al-haradi.jpeg" alt="نجوم الحرادي"/></div><small>haradi-cup.byyassmin.com</small></div>
  </div>;
}

export default function Poster({settings}:{settings:Record<string,string>}){
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const poster=readPoster(settings);
  return <div className="poster-page"><p className="muted">البوستر الحالي للبطولة. تحدّثه اللجنة المنظمة عند الانتقال بين مراحل المنافسة.</p><PosterArtwork poster={poster}/><div className="poster-actions"><button className="primary" disabled={busy} onClick={async()=>{setBusy(true);setError("");try{await downloadPoster(poster)}catch{setError("تعذّر تنزيل الصورة. حاول من المتصفح مرة أخرى.")}finally{setBusy(false)}}}>{busy?"جارٍ تجهيز الصورة...":"تحميل البوستر PNG"}</button>{error&&<p role="alert">{error}</p>}</div></div>;
}
