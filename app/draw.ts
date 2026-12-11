export type DrawPlayer = {id:string;name:string;position:string};
export type DrawTeam = {name:string;group:string;players:DrawPlayer[]};
export type DrawResult = {teams:DrawTeam[];waiting:DrawPlayer[];total:number};

const shuffle=<T,>(values:T[])=>{
  const copy=[...values];
  for(let i=copy.length-1;i>0;i--){const n=new Uint32Array(1);crypto.getRandomValues(n);const j=n[0]%(i+1);[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
};

export function makeDraw(players:DrawPlayer[]):DrawResult{
  const teamCount=Math.floor(players.length/36)*4;
  if(teamCount<4)throw new Error("تحتاج القرعة إلى ٣٦ لاعبًا معتمدًا على الأقل لتشكيل ٤ فرق.");
  const goalies=shuffle(players.filter(p=>p.position==="حارس مرمى"));
  if(goalies.length<teamCount)throw new Error(`يلزم حارس مرمى واحد على الأقل لكل فريق (${teamCount} حراس مطلوبون).`);
  const remaining=shuffle([...goalies.slice(teamCount),...players.filter(p=>p.position!=="حارس مرمى")]);
  const selected=remaining.slice(0,teamCount*8);
  const waiting=remaining.slice(teamCount*8);
  const teams:DrawTeam[]=Array.from({length:teamCount},(_,i)=>({name:`فريق ${new Intl.NumberFormat("ar-OM").format(i+1)}`,group:String.fromCharCode(65+Math.floor(i/4)),players:[goalies[i]]}));
  const buckets=new Map<string,DrawPlayer[]>();
  for(const player of selected)buckets.set(player.position,[...(buckets.get(player.position)||[]),player]);
  while([...buckets.values()].some(bucket=>bucket.length)){
    const available=[...buckets.entries()].filter(([,bucket])=>bucket.length);
    const largest=Math.max(...available.map(([,bucket])=>bucket.length));
    const category=shuffle(available.filter(([,bucket])=>bucket.length===largest))[0][0];
    const player=buckets.get(category)!.pop()!;
    const candidates=shuffle(teams.map((_,i)=>i).filter(i=>teams[i].players.length<9));
    candidates.sort((a,b)=>teams[a].players.filter(p=>p.position===category).length-teams[b].players.filter(p=>p.position===category).length||teams[a].players.length-teams[b].players.length);
    if(!candidates.length)throw new Error("تعذّر إكمال توزيع المراكز.");
    teams[candidates[0]].players.push(player);
  }
  if(teams.some(team=>team.players.length!==9))throw new Error("لم يكتمل توزيع تسعة لاعبين لكل فريق.");
  return {teams,waiting,total:players.length};
}
