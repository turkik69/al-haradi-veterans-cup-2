import { env } from "cloudflare:workers";
import { isSupervisor, supervisorExists } from "../../supervisor-auth";

export const dynamic = "force-dynamic";

export async function GET(request:Request) {
  const db = env.DB;
  const [playerRows, teamRows, fixtureRows, goalRows] = await Promise.all([
    db.prepare("SELECT id, name, position, team_id FROM players WHERE status = 'approved' ORDER BY name").all(),
    db.prepare("SELECT id, name, group_name, captain_id, payment FROM teams ORDER BY group_name, name").all(),
    db.prepare("SELECT * FROM fixtures ORDER BY kickoff, rowid").all(),
    db.prepare("SELECT player_id, SUM(count) AS total FROM goals GROUP BY player_id ORDER BY total DESC").all(),
  ]);
  const [count,settings,supervisorConfigured,supervisorSignedIn] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS total FROM players WHERE status = 'approved'").first<{total:number}>(),
    db.prepare("SELECT key,value FROM settings").all<{key:string;value:string}>(),
    supervisorExists(),
    isSupervisor(request),
  ]);
  return Response.json({ players:playerRows.results, teams:teamRows.results, fixtures:fixtureRows.results, goals:goalRows.results, approvedCount:count?.total ?? 0, settings:Object.fromEntries(settings.results.map(x=>[x.key,x.value])), supervisorSetupRequired:!supervisorConfigured, supervisorSignedIn }, {headers:{"Cache-Control":"no-store"}});
}
