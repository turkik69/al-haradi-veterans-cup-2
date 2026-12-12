export type PosterBox={title:string;body:string};
export type PosterData={stage:string;heading:string;subheading:string;note:string;footer:string;boxes:PosterBox[]};

export const posterStages=[
  ["soon","قريبًا"],["registration","فتح التسجيل"],["draw","القرعة"],
  ["groups","دور المجموعات"],["knockout","الأدوار الإقصائية"],
  ["final","النهائي"],["closing","الختام"],
] as const;

export const posterTemplates:Record<string,PosterData>={
  soon:{stage:"soon",heading:"قريبًا",subheading:"قدامى لاعبي الحرادي يعودون إلى الملعب",note:"موعد البطولة يُعلن لاحقًا",footer:"تابعوا الإعلان عبر موقع البطولة",boxes:[{title:"من أبناء الحرادي",body:"المشاركة للاعبين بعمر ٤٠ عامًا فأكثر"},{title:"روح الفريق",body:"٩ لاعبين في كل فريق · ٦ في الملعب و٣ احتياط"}]},
  registration:{stage:"registration",heading:"التسجيل مفتوح",subheading:"انضم إلى بطولة الشيخ الثانية",note:"سجّل عبر موقع البطولة",footer:"قدّم طلبك الآن · تُراجع الأهلية قبل القبول",boxes:[{title:"شرط المشاركة",body:"من أبناء الحرادي بعمر ٤٠ عامًا فأكثر"},{title:"الرسوم",body:"ريال عُماني لكل لاعب بعد تشكيل الفرق"}]},
  draw:{stage:"draw",heading:"ترقّبوا القرعة",subheading:"اللجنة تُوزّع اللاعبين حسب مراكزهم",note:"الفرق والمجموعات تُعلن قريبًا",footer:"تابعوا النتائج عبر موقع البطولة",boxes:[{title:"٩ لاعبين",body:"لكل فريق · ٦ أساسيون و٣ احتياط"},{title:"٤ فرق",body:"في كل مجموعة بعد اكتمال التسجيل"}]},
  groups:{stage:"groups",heading:"انطلاق المجموعات",subheading:"المنافسة تبدأ بين فرق الحرادي",note:"تابعوا الجدول والترتيب المباشر",footer:"المواعيد والنتائج عبر موقع البطولة",boxes:[{title:"المباراة القادمة",body:"أدخل الفريقين والموعد هنا"},{title:"ترتيب المجموعة",body:"حدّث التفاصيل بعد كل جولة"}]},
  knockout:{stage:"knockout",heading:"طريق النهائي",subheading:"الأدوار الإقصائية تشتعل",note:"تابعوا المواجهات عبر الموقع",footer:"المواعيد والنتائج عبر موقع البطولة",boxes:[{title:"المواجهة الأولى",body:"أدخل الفريقين والموعد"},{title:"المواجهة الثانية",body:"أدخل الفريقين والموعد"}]},
  final:{stage:"final",heading:"ليلة النهائي",subheading:"من يرفع كأس بطولة الشيخ الثانية؟",note:"موعد النهائي يُعلن عبر الموقع",footer:"تابعوا المباراة والنتيجة",boxes:[{title:"الطرف الأول",body:"اسم الفريق المتأهل"},{title:"الطرف الثاني",body:"اسم الفريق المتأهل"}]},
  closing:{stage:"closing",heading:"ختام البطولة",subheading:"شكرًا لكل من شارك وصنع الذكرى",note:"مبارك للأبطال",footer:"بطولة الشيخ الثانية · الحرادي",boxes:[{title:"بطل البطولة",body:"اسم الفريق الفائز"},{title:"أفضل اللاعبين",body:"الهداف وأفضل حارس"}]},
};

export function readPoster(settings:Record<string,string>):PosterData{
  const stage=posterStages.some(([key])=>key===settings.poster_stage)?settings.poster_stage:"soon";
  const base=posterTemplates[stage];
  let boxes:PosterBox[]=base.boxes;
  try{const value=JSON.parse(settings.poster_boxes||"null");if(Array.isArray(value)&&value.length<=4&&value.every(x=>typeof x.title==="string"&&typeof x.body==="string"))boxes=value;}catch{}
  return {stage,heading:settings.poster_heading??base.heading,subheading:settings.poster_subheading??base.subheading,note:settings.poster_note??base.note,footer:settings.poster_footer??base.footer,boxes};
}
