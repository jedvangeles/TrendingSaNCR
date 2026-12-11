import {randomUUID} from 'node:crypto';
import {trendSummary} from './trends.mjs';

export const sections = ['Campaign performance','Audience & Engagements','Trend Radar & Trend Power','Rule-based sentiment','Keywords matching','Trend Guard review','Data coverage & limitations'];
const platforms = ['Facebook','Instagram','TikTok','YouTube','LinkedIn','X'];

export async function reportStore(db,keywords,signals,filterDate){
  await db.exec('CREATE TABLE IF NOT EXISTS dashboard_reports (id VARCHAR(64) PRIMARY KEY, created_at VARCHAR(32) NOT NULL, title VARCHAR(180) NOT NULL, payload '+(db.driver==='mysql'?'LONGTEXT':'TEXT')+' NOT NULL)');
  async function generate(input){
    const {campaign='',platform='',window='all'}=input;
    const title=typeof input.title==='string'?input.title.trim():'';
    if(!title || title.length>180)throw Error('Enter a report title of 1–180 characters.');
    if(!Array.isArray(input.sections)||!input.sections.length||input.sections.some(s=>!sections.includes(s)))throw Error('Choose at least one valid report section.');
    if(typeof campaign!=='string'||(platform&&!platforms.includes(platform))||!['all','1','7','30'].includes(window))throw Error('Invalid report filters.');
    const group=campaign?(await db.all('SELECT name FROM campaigns WHERE id=?',[campaign]))[0]:null;
    if(campaign&&!group)throw Error('Choose an existing campaign.');
    const created_at=new Date().toISOString();
    const clauses=[],args=[];
    if(campaign){clauses.push('campaign_id=?');args.push(campaign);}
    if(platform){clauses.push('platform=?');args.push(platform);}
    const rows=await db.all('SELECT campaign_id,payload FROM records'+(clauses.length?' WHERE '+clauses.join(' AND '):''),args);
    const records=rows.map(r=>({...JSON.parse(r.payload),campaign_id:r.campaign_id})).filter(r=>filterDate(r,window,created_at));
    if(!records.length)throw Error('No saved records match these filters.');
    const posts=records.filter(r=>r.type==='content'),comments=records.filter(r=>r.type==='comment');
    const selected=sections.filter(s=>input.sections.includes(s));
    const needsAnalysis=selected.some(s=>sections.slice(2,5).includes(s));
    const analysis=needsAnalysis?await keywords.analyze(records,campaign):[];
    const entries={};
    const sum=values=>values.some(Number.isFinite)?values.filter(Number.isFinite).reduce((a,b)=>a+b,0):'Unavailable';
    entries[sections[0]]=[['Content items',posts.length],['Saved profiles',records.filter(r=>r.type==='profile').length],['Known interactions',sum(posts.flatMap(r=>[r.likes,r.comments,r.shares,r.saves]))],['Views or plays',sum(posts.map(r=>r.views??r.plays))]];
    entries[sections[1]]=[['Collected comments',comments.length],['Reported comments',sum(posts.map(r=>r.comments))],['Distinct commenter identities',new Set(comments.filter(r=>r.author).map(r=>JSON.stringify([r.campaign_id,r.platform,r.author]))).size]];
    if(selected.includes(sections[2])){
      const trends=trendSummary(records,analysis);
      entries[sections[2]]=[['Tracked terms with matches',trends.radar.length],...trends.power.slice(0,10).map(r=>[r.term+' ('+r.type+')',r.count+' matches; '+r.active+' of '+r.total+' eligible weeks'])];
    }
    if(selected.includes(sections[3])){
      const commentKeys=new Set(comments.map(c=>c.campaign_id+':'+c.key));
      const eligible=analysis.filter(a=>commentKeys.has(a.campaign+':'+a.key));
      const counts={Positive:0,Negative:0,Neutral:0,Mixed:0,'Context review':0,Unclassified:0};
      for(const a of eligible)counts[a.decision||a.result]++;
      entries[sections[3]]=[['Comments with usable text',eligible.length],...Object.entries(counts)];
    }
    if(selected.includes(sections[4])){
      const hits=new Map();
      for(const a of analysis)for(const h of a.hits)hits.set(h.term,(hits.get(h.term)||0)+1);
      entries[sections[4]]=[['Matched terms',hits.size],...Array.from(hits).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10)];
    }
    if(selected.includes(sections[5])){
      const flags=await signals.list(records);
      entries[sections[5]]=[['Flagged groups',flags.length],...['Pending review','Reviewed','Dismissed'].map(s=>[s,flags.filter(f=>f.status===s).length])];
    }
    entries[sections[6]]=[['Platforms represented',[...new Set(records.map(r=>r.platform))].sort().join(', ')],['Content with at least one interaction counter',posts.filter(r=>[r.likes,r.comments,r.shares,r.saves].some(Number.isFinite)).length+' of '+posts.length],['Coverage','Saved records only. Missing counters are excluded. Profiles use their latest saved observation.']];
    const report={id:randomUUID(),title,created_at,campaign:group?.name||'All campaigns',platform:platform||'All platforms',window,sections:selected.map(name=>({name,rows:entries[name]}))};
    await db.exec('INSERT INTO dashboard_reports (id,created_at,title,payload) VALUES (?,?,?,?)',[report.id,created_at,title,JSON.stringify(report)]);
    return report;
  }
  return {generate,list:()=>db.all('SELECT id,title,created_at FROM dashboard_reports ORDER BY created_at DESC,id DESC'),async get(id){const [row]=await db.all('SELECT payload FROM dashboard_reports WHERE id=?',[id]);return row?JSON.parse(row.payload):null;}};
}
