import {PosterData,posterStages} from "./poster-config";

function loadImage(src:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}
function lines(ctx:CanvasRenderingContext2D,value:string,maxWidth:number,maxLines:number){
  const result:string[]=[];
  for(const paragraph of value.split("\n")){
    let line="";
    for(const word of paragraph.split(/\s+/).filter(Boolean)){
      const next=line?`${line} ${word}`:word;
      if(ctx.measureText(next).width>maxWidth&&line){result.push(line);line=word;}else line=next;
    }
    if(line)result.push(line);
  }
  return result.slice(0,maxLines);
}
function centered(ctx:CanvasRenderingContext2D,text:string,y:number,width:number,size:number,color:string,maxLines=2,lineHeight=1.3){
  ctx.font=`700 ${size}px "Noto Arabic", sans-serif`;ctx.fillStyle=color;ctx.textAlign="center";ctx.direction="rtl";
  const values=lines(ctx,text,width,maxLines);
  values.forEach((line,i)=>ctx.fillText(line,540,y+i*size*lineHeight));
}
function rounded(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}

export async function downloadPoster(poster:PosterData){
  await Promise.all([document.fonts.load('700 90px "Noto Arabic"'),document.fonts.load('700 64px "Naskh Title"')]);
  const [background,logo,host]=await Promise.all([loadImage("/stadium-night.png"),loadImage("/icon-512.png"),loadImage("/nujum-al-haradi.jpeg")]);
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
  ctx.fillStyle="#071322";ctx.fillRect(0,0,1080,1350);
  const scale=Math.max(1080/background.width,1350/background.height),w=background.width*scale,h=background.height*scale;
  ctx.drawImage(background,(1080-w)/2,(1350-h)/2,w,h);
  const shade=ctx.createLinearGradient(0,0,0,1350);shade.addColorStop(0,"#061221ce");shade.addColorStop(.45,"#0612218c");shade.addColorStop(.7,"#06122155");shade.addColorStop(1,"#061221ef");ctx.fillStyle=shade;ctx.fillRect(0,0,1080,1350);
  ctx.drawImage(logo,455,42,170,170);
  centered(ctx,"بطولة الشيخ الثانية",237,910,37,"#ffe0a7",1);
  rounded(ctx,300,280,480,72,35);ctx.fillStyle="#85273b";ctx.fill();ctx.strokeStyle="#e6c17f";ctx.lineWidth=3;ctx.stroke();
  centered(ctx,posterStages.find(([key])=>key===poster.stage)?.[1]||"قريبًا",329,440,33,"#ffe7b9",1);
  centered(ctx,poster.heading,445,940,88,"#fff",2,1.25);
  centered(ctx,poster.subheading,575,900,38,"#f5d89e",2,1.5);
  ctx.fillStyle="#e4bc75";rounded(ctx,440,670,200,6,3);ctx.fill();
  const count=poster.boxes.length,cols=count===1?1:2,rows=Math.ceil(count/cols),cardW=cols===1?880:430,cardH=rows>1?145:180,gap=22,startY=rows>1?805:945;
  poster.boxes.forEach((box,i)=>{
    const col=i%cols,row=Math.floor(i/cols),x=cols===1?100:100+col*(cardW+20),y=startY+row*(cardH+gap);
    rounded(ctx,x,y,cardW,cardH,16);ctx.fillStyle="#781e36ef";ctx.fill();ctx.strokeStyle="#e5b978";ctx.lineWidth=2;ctx.stroke();
    const center=x+cardW/2;ctx.save();ctx.translate(center-540,0);
    centered(ctx,box.title,y+48,cardW-36,cols===1?42:36,"#ffe1a1",2,1.1);
    centered(ctx,box.body,y+(rows>1?94:110),cardW-32,cols===1?28:25,"#fff",2,1.3);
    ctx.restore();
  });
  ctx.fillStyle="#081526e8";ctx.fillRect(0,1158,1080,192);ctx.strokeStyle="#d9b675";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,1158);ctx.lineTo(1080,1158);ctx.stroke();
  centered(ctx,poster.note,1208,970,35,"#ffe1a3",1);
  centered(ctx,poster.footer,1260,850,27,"#fff",1);
  ctx.save();ctx.beginPath();ctx.arc(178,1243,32,0,Math.PI*2);ctx.clip();ctx.drawImage(host,146,1211,64,64);ctx.restore();
  ctx.font="700 24px Arial";ctx.direction="ltr";ctx.textAlign="center";ctx.fillStyle="#e9cb91";ctx.fillText("haradi-cup.byyassmin.com",540,1320);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG failed")),"image/png"));
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=`haradi-cup-${poster.stage}.png`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
