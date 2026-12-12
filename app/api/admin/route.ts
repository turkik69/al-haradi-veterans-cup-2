import { env } from "cloudflare:workers";
import { isSupervisor, sameOrigin } from "../../supervisor-auth";
import { makeDraw, type DrawResult, type DrawPlayer } from "../../draw";
import { textFields, designDefaults } from "../../site-design";
import {posterStages} from "../../poster-config";

async function authorized(request:Request) {
  return isSupervisor(request);
}

const fail = (message:string,status=400) => Response.json({message},{status});

export async function GET(request:Request) {
  if (!await authorized(request)) return fail("غير مصرح",401);
  const db = env.DB;
  const [players,teams,fixtures,settings,draft] = await Promise.all([
    db.prepare("SELECT id,name,phone,birth_date,affiliation,proof_key,position,status,payment,team_id,created_at FROM players ORDER BY created_at DESC").all(),
    db.prepare("SELECT * FROM teams ORDER BY group_name,name").all(),
    db.prepare("SELECT * FROM fixtures ORDER BY kickoff,rowid").all(),
    db.prepare("SELECT key,value FROM settings").all<{key:string;value:string}>(),
    db.prepare("SELECT nonce,payload FROM draw_draft WHERE id=1").first<{nonce:string;payload:string}>(),
  ]);
  return Response.json({players:players.results,teams:teams.results,fixtures:fixtures.results,settings:Object.fromEntries(settings.results.map(x=>[x.key,x.value])),drawDraft:draft?{nonce:draft.nonce,...JSON.parse(draft.payload)}:null},{headers:{"Cache-Control":"no-store"}});
}

async function drawEligible(){
  const db=env.DB;
  const settings=await db.prepare("SELECT key,value FROM settings WHERE key IN ('registration_close','registration_closed')").all<{key:string;value:string}>();
  const values=Object.fromEntries(settings.results.map(x=>[x.key,x.value]));
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Muscat",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  if(values.registration_closed!=="1"&&(!values.registration_close||today<=values.registration_close))throw new Error("أغلق التسجيل أولًا أو انتظر انتهاء آخر يوم معلن للتسجيل.");
  const pending=await db.prepare("SELECT COUNT(*) AS n FROM players WHERE status='pending'").first<{n:number}>();
  if(pending?.n)throw new Error(`راجع ${pending.n} طلبًا معلقًا قبل إجراء القرعة.`);
  const existing=await db.prepare("SELECT COUNT(*) AS n FROM teams").first<{n:number}>();
  if(existing?.n)throw new Error("الفرق أُنشئت بالفعل. تُجرى القرعة قبل التوزيع اليدوي.");
  const matches=await db.prepare("SELECT COUNT(*) AS n FROM fixtures").first<{n:number}>();
  if(matches?.n)throw new Error("لا يمكن إجراء القرعة بعد جدولة المباريات.");
  const players=await db.prepare("SELECT id,name,position FROM players WHERE status='approved' AND team_id IS NULL ORDER BY id").all<DrawPlayer>();
  return players.results;
}

export async function POST(request:Request) {
  if (!await authorized(request)) return fail("غير مصرح",401);
  if (!sameOrigin(request)) return fail("مصدر الطلب غير مصرح",403);
  let p:Record<string,unknown>; try {p=await request.json();} catch{return fail("طلب غير صالح");}
  const action = String(p.action||""), id=String(p.id||""), db=env.DB;
  if(action === "close_registration"){
    await db.prepare("INSERT INTO settings(key,value) VALUES('registration_closed','1') ON CONFLICT(key) DO UPDATE SET value='1'").run();
  } else if(action === "preview_draw"){
    try{
      const players=await drawEligible(),draft=makeDraw(players),nonce=crypto.randomUUID();
      await db.prepare("INSERT INTO draw_draft(id,nonce,payload,created_at) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET nonce=excluded.nonce,payload=excluded.payload,created_at=excluded.created_at").bind(nonce,JSON.stringify(draft),new Date().toISOString()).run();
      return Response.json({ok:true,drawDraft:{nonce,...draft}});
    }catch(e){return fail(e instanceof Error?e.message:"تعذّر إعداد القرعة.")}
  } else if(action === "commit_draw"){
    const stored=await db.prepare("SELECT nonce,payload FROM draw_draft WHERE id=1").first<{nonce:string;payload:string}>();
    if(!stored||stored.nonce!==String(p.nonce||""))return fail("هذه القرعة لم تعد متاحة. أعد المعاينة.",409);
    let current:DrawPlayer[];
    try{current=await drawEligible()}catch(e){return fail(e instanceof Error?e.message:"تعذّر اعتماد القرعة.")}
    const draft=JSON.parse(stored.payload) as DrawResult;
    const currentMap=new Map(current.map(player=>[player.id,player]));
    const all=[...draft.teams.flatMap(team=>team.players),...draft.waiting];
    if(current.length!==draft.total||all.length!==draft.total||new Set(all.map(p=>p.id)).size!==draft.total||all.some(player=>currentMap.get(player.id)?.position!==player.position))return fail("تغيرت قائمة اللاعبين. أعد معاينة القرعة.",409);
    if(draft.teams.length%4||draft.teams.some(team=>team.players.length!==9||!team.players.some(p=>p.position==="حارس مرمى")))return fail("بيانات القرعة غير مكتملة.");
    const statements: D1PreparedStatement[]=[];
    for(const team of draft.teams){
      const teamId=crypto.randomUUID();
      statements.push(db.prepare("INSERT INTO teams(id,name,group_name) VALUES(?,?,?)").bind(teamId,team.name,team.group));
      for(const player of team.players)statements.push(db.prepare("UPDATE players SET team_id=? WHERE id=? AND status='approved' AND team_id IS NULL").bind(teamId,player.id));
    }
    statements.push(db.prepare("INSERT INTO settings(key,value) VALUES('draw_committed_at',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(new Date().toISOString()));
    statements.push(db.prepare("DELETE FROM draw_draft WHERE id=1"));
    try{await db.batch(statements)}catch{return fail("تعذّر اعتماد القرعة؛ لم يتغير التوزيع.",500)}
  } else if (action === "settings") {
    const fields=["registration_close","tournament_start","venue","sponsor"];
    for(const key of fields){const value=String(p[key]||"").trim().slice(0,100);if(key.endsWith("close")||key.endsWith("start")){if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))return fail("صيغة التاريخ غير صحيحة.");}
      await db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,value).run();}
  } else if (action === "site_design") {
    const updates: [string,string][]=[];
    for(const [key] of textFields){
      const value=p[key];
      if(typeof value!=="string"||value.length>600)return fail("راجع النصوص؛ الحد الأقصى ٦٠٠ حرف لكل حقل.");
      updates.push([key,value.trim()]);
    }
    for(const key of ["design_heading_font","design_body_font"] as const){
      const value=String(p[key]??designDefaults[key]);
      if(!["naskh","sans"].includes(value))return fail("نوع الخط غير صحيح.");
      updates.push([key,value]);
    }
    for(const [key,min,max] of [["design_title_size",70,180],["design_heading_size",24,52],["design_body_size",14,22]] as const){
      const value=Number(p[key]);
      if(!Number.isInteger(value)||value<min||value>max)return fail("حجم الخط خارج الحدود المسموحة.");
      updates.push([key,String(value)]);
    }
    for(const key of ["design_navy","design_red","design_gold"] as const){
      const value=String(p[key]??"");
      if(!/^#[0-9a-fA-F]{6}$/.test(value))return fail("لون غير صحيح.");
      updates.push([key,value]);
    }
    await db.batch(updates.map(([key,value])=>db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,value)));
  } else if (action === "poster") {
    const stage=String(p.stage||"");
    if(!posterStages.some(([key])=>key===stage))return fail("مرحلة البوستر غير صحيحة.");
    const textLimits={heading:52,subheading:110,note:75,footer:75} as const;
    const updates:[string,string][]=[["poster_stage",stage]];
    for(const [key,limit] of Object.entries(textLimits)){
      const value=p[key];
      if(typeof value!=="string"||value.length>limit||(key==="heading"&&!value.trim()))return fail("راجع نصوص البوستر وأطوالها.");
      updates.push([`poster_${key}`,value.trim()]);
    }
    const boxes=p.boxes;
    if(!Array.isArray(boxes)||boxes.length>4||boxes.some(x=>!x||typeof x.title!=="string"||typeof x.body!=="string"||!x.title.trim()||!x.body.trim()||x.title.length>45||x.body.length>90))return fail("راجع مربعات البوستر: حتى أربعة مربعات بنصوص موجزة.");
    updates.push(["poster_boxes",JSON.stringify(boxes.map(x=>({title:x.title.trim(),body:x.body.trim()})))]);
    await db.batch(updates.map(([key,value])=>db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,value)));
  } else if (action === "player") {
    const status=String(p.status||"");
    if(!["approved","rejected","pending"].includes(status)) return fail("حالة غير صحيحة");
    await db.prepare("UPDATE players SET status = ?, team_id = CASE WHEN ? = 'approved' THEN team_id ELSE NULL END WHERE id = ?").bind(status,status,id).run();
  } else if(action === "position"){
    const position=String(p.position||"");
    if(!["حارس مرمى","دفاع","وسط","هجوم"].includes(position))return fail("مركز اللاعب غير صحيح.");
    const drawn=await db.prepare("SELECT 1 FROM teams LIMIT 1").first();
    if(drawn)return fail("لا يمكن تغيير المركز بعد اعتماد الفرق.");
    await db.prepare("UPDATE players SET position=? WHERE id=?").bind(position,id).run();
    await db.prepare("DELETE FROM draw_draft WHERE id=1").run();
  } else if (action === "team") {
    const name=String(p.name||"").trim(), group=String(p.group||"").trim().toUpperCase();
    if(name.length<2||name.length>60||!/^[A-Z]$/.test(group)) return fail("أدخل اسم فريق ومجموعة بالحرف اللاتيني.");
    const n=await db.prepare("SELECT COUNT(*) AS n FROM teams WHERE group_name = ?").bind(group).first<{n:number}>();
    if((n?.n||0)>=4) return fail("المجموعة تضم أربعة فرق بحد أقصى.");
    await db.prepare("INSERT INTO teams (id,name,group_name) VALUES (?,?,?)").bind(crypto.randomUUID(),name,group).run();
  } else if (action === "assign") {
    const teamId=String(p.teamId||"");
    const player=await db.prepare("SELECT status FROM players WHERE id = ?").bind(id).first<{status:string}>();
    if(player?.status!=="approved") return fail("اعتمد اللاعب أولًا.");
    const team=await db.prepare("SELECT id FROM teams WHERE id = ?").bind(teamId).first();
    if(!team) return fail("الفريق غير موجود.");
    const n=await db.prepare("SELECT COUNT(*) AS n FROM players WHERE team_id = ?").bind(teamId).first<{n:number}>();
    if((n?.n||0)>=9) return fail("الفريق مكتمل: ٩ لاعبين.");
    await db.prepare("UPDATE players SET team_id = ? WHERE id = ?").bind(teamId,id).run();
  } else if(action === "captain") {
    const player=await db.prepare("SELECT team_id FROM players WHERE id = ? AND status = 'approved'").bind(String(p.playerId||"")).first<{team_id:string}>();
    if(player?.team_id!==id) return fail("اختر قائدًا من الفريق.");
    await db.prepare("UPDATE teams SET captain_id = ? WHERE id = ?").bind(String(p.playerId),id).run();
  } else if(action === "payment") {
    const payment=String(p.payment||"");
    if(!["paid","pending"].includes(payment)) return fail("حالة غير صحيحة.");
    const n=await db.prepare("SELECT COUNT(*) AS n FROM players WHERE team_id = ?").bind(id).first<{n:number}>();
    if((n?.n||0)!==9 && payment==="paid") return fail("اعتمد تسعة لاعبين قبل إثبات سداد الفريق.");
    await db.prepare("UPDATE teams SET payment = ? WHERE id = ?").bind(payment,id).run();
  } else if(action === "fixture") {
    const home=String(p.homeId||""),away=String(p.awayId||""),stage=String(p.stage||"groups");
    if(home===away||!["groups","semifinal","third","final"].includes(stage)) return fail("مباراة غير صحيحة.");
    const t=await db.prepare("SELECT id,group_name FROM teams WHERE id IN (?,?)").bind(home,away).all<{id:string;group_name:string}>();
    if(t.results.length!==2 || (stage==="groups" && t.results[0].group_name!==t.results[1].group_name)) return fail("مباراة المجموعة بين فريقين من المجموعة نفسها.");
    await db.prepare("INSERT INTO fixtures (id,home_id,away_id,stage,kickoff,venue) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),home,away,stage,String(p.kickoff||"")||null,String(p.venue||"").slice(0,90)||null).run();
  } else if(action === "result") {
    const h=Number(p.homeScore),a=Number(p.awayScore);
    if(!Number.isInteger(h)||!Number.isInteger(a)||h<0||a<0||h>99||a>99) return fail("أدخل نتيجة صحيحة.");
    await db.prepare("UPDATE fixtures SET home_score = ?, away_score = ?, status = 'completed' WHERE id = ?").bind(h,a,id).run();
  } else if(action === "goal") {
    const playerId=String(p.playerId||""),count=Number(p.count||1);
    if(!Number.isInteger(count)||count<1||count>20) return fail("عدد الأهداف غير صحيح.");
    const match=await db.prepare("SELECT home_id,away_id,status FROM fixtures WHERE id = ?").bind(id).first<{home_id:string;away_id:string;status:string}>();
    const player=await db.prepare("SELECT team_id FROM players WHERE id = ? AND status='approved'").bind(playerId).first<{team_id:string}>();
    if(!match||match.status!=="completed"||![match.home_id,match.away_id].includes(player?.team_id||"")) return fail("اختر لاعبًا في مباراة مكتملة.");
    await db.prepare("INSERT INTO goals (id,fixture_id,player_id,count) VALUES (?,?,?,?)").bind(crypto.randomUUID(),id,playerId,count).run();
  } else return fail("عملية غير معروفة.");
  return Response.json({ok:true});
}
