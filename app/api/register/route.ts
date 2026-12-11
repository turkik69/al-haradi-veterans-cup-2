import { env } from "cloudflare:workers";

const response = (message:string, status=400) => Response.json({message}, {status});

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 10_500_000) return response("المرفقات أكبر من المسموح.",413);
  let data: FormData;
  try { data = await request.formData(); } catch { return response("بيانات الطلب غير صالحة."); }
  const name = String(data.get("name") ?? "").trim().replace(/\s+/g," ");
  const phone = String(data.get("phone") ?? "").trim();
  const dob = String(data.get("birthDate") ?? "");
  const position = String(data.get("position") ?? "");
  const affiliation = String(data.get("affiliation") ?? "");
  if (name.length < 5 || name.length > 100 || !/^[\p{L}\s.'-]+$/u.test(name)) return response("أدخل الاسم الثلاثي بصورة صحيحة.");
  if (!/^(?:\+?968)?[279]\d{7}$/.test(phone)) return response("أدخل رقم هاتف عُمانيًا صحيحًا.");
  const parsedDate = new Date(dob+"T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10) !== dob) return response("تاريخ الميلاد غير صحيح.");
  const omanToday = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Muscat",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const cutoff = `${Number(omanToday.slice(0,4))-40}${omanToday.slice(4)}`;
  const [close,closed]=await Promise.all([
    env.DB.prepare("SELECT value FROM settings WHERE key='registration_close'").first<{value:string}>(),
    env.DB.prepare("SELECT value FROM settings WHERE key='registration_closed'").first<{value:string}>(),
  ]);
  if(closed?.value==="1"||(close?.value && omanToday>close.value)) return response("انتهت فترة التسجيل في البطولة.",403);
  if (dob > cutoff || dob < "1900-01-01") return response("التسجيل متاح لمن بلغوا ٤٠ عامًا عند التسجيل.");
  if (!["حارس مرمى","دفاع","وسط","هجوم"].includes(position)) return response("اختر مركز اللعب.");
  if (affiliation !== "من أبناء الحرادي") return response("المشاركة لأبناء الحرادي فقط، ولو كانوا يقيمون خارجها.");
  if (data.get("consent") !== "yes") return response("يرجى الإقرار بصحة البيانات والموافقة على مراجعة البطاقة للاعتماد.");
  const photo = data.get("card");
  if (!(photo instanceof File) || photo.size < 1000 || photo.size > 5_000_000 || !["image/jpeg","image/png","image/webp"].includes(photo.type)) return response("ارفع صورة واضحة للبطاقة بصيغة JPG أو PNG أو WebP، لا تتجاوز ٥ ميجابايت.");
  const bytes = new Uint8Array(await photo.arrayBuffer());
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const webp = String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (!((photo.type === "image/jpeg" && jpeg) || (photo.type === "image/png" && png) || (photo.type === "image/webp" && webp))) return response("الملف ليس صورة صالحة.");
  const proof = data.get("proof");
  if (proof instanceof File && proof.size > 0 && (proof.size > 5_000_000 || !["image/jpeg","image/png","image/webp","application/pdf"].includes(proof.type))) return response("مستند إثبات الصلة يجب أن يكون صورة أو PDF بحجم لا يتجاوز ٥ ميجابايت.");
  const proofBytes = proof instanceof File && proof.size > 0 ? new Uint8Array(await proof.arrayBuffer()) : null;
  if (proofBytes) {
    const pdf = String.fromCharCode(...proofBytes.slice(0,5)) === "%PDF-";
    const valid = (proof as File).type === "application/pdf" ? pdf : (proof as File).type === "image/jpeg" ? proofBytes[0]===0xff && proofBytes[1]===0xd8 : (proof as File).type === "image/png" ? proofBytes[0]===0x89 && proofBytes[1]===0x50 : String.fromCharCode(...proofBytes.slice(0,4)) === "RIFF" && String.fromCharCode(...proofBytes.slice(8,12)) === "WEBP";
    if (!valid) return response("المستند الإضافي غير صالح.");
  }
  const normalizedPhone = phone.replace(/^\+?968/, "");
  const existing = await env.DB.prepare("SELECT 1 FROM players WHERE phone = ?").bind(normalizedPhone).first();
  if (existing) return response("هذا الرقم مسجل مسبقًا. تواصل مع المنظم لتعديل الطلب.",409);
  const id = crypto.randomUUID();
  const key = `cards/${id}`;
  const proofKey = proofBytes ? `proofs/${id}` : null;
  try {
    await env.BUCKET.put(key, bytes, {httpMetadata:{contentType:photo.type}});
    if(proofBytes && proofKey) await env.BUCKET.put(proofKey, proofBytes, {httpMetadata:{contentType:(proof as File).type}});
    await env.DB.prepare("INSERT INTO players (id,name,phone,birth_date,card_key,affiliation,proof_key,position,status,payment,created_at) VALUES (?,?,?,?,?,?,?,?,'pending','pending',?)")
      .bind(id,name,normalizedPhone,dob,key,affiliation,proofKey,position,new Date().toISOString()).run();
    return Response.json({message:"وصل طلب التسجيل. سيراجع المنظم البطاقة، ثم تُشكّل الفرق ويجمع كل قائد رسوم فريقه.",reference:id.slice(0,8).toUpperCase()}, {status:201});
  } catch (e) {
    await env.BUCKET.delete(key).catch(()=>{});
    if(proofKey) await env.BUCKET.delete(proofKey).catch(()=>{});
    if (String(e).includes("UNIQUE")) return response("هذا الرقم مسجل مسبقًا. تواصل مع المنظم لتعديل الطلب.",409);
    return response("تعذّر حفظ الطلب مؤقتًا. حاول لاحقًا.",500);
  }
}
