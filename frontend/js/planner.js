// NARAITO GATE OS - Study Planner (planner.js) - Built by Naraito
'use strict';
const SUBS=['Programming in C','Data Structures','Algorithms','Operating Systems','Computer Networks','DBMS','Theory of Computation','Compiler Design','Digital Logic','Discrete Mathematics','Linear Algebra','Probability','Calculus','General Aptitude'];
const PK='gate_study_plan';
function _get(){const s=localStorage.getItem(PK);return s?JSON.parse(s):{weeks:[]};}
function _save(p){localStorage.setItem(PK,JSON.stringify(p));}
function _render(){const root=document.getElementById('plannerRoot');if(!root)return;const p=_get();(!p.weeks||!p.weeks.length)?_setup(root):_schedule(root,p);}
function _setup(root){
  root.innerHTML='<div style="max-width:600px;margin:0 auto;"><div style="text-align:center;margin-bottom:24px;"><div style="font-size:48px;margin-bottom:12px;">&#129504;</div><div style="font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--accent-cyan);letter-spacing:1px;">CREATE YOUR STUDY PLAN</div></div>'+
  '<div class="grid-2" style="gap:14px;margin-bottom:16px;"><div class="form-group"><label class="form-label">START DATE</label><input type="date" class="form-input" id="startDate"/></div><div class="form-group"><label class="form-label">GATE EXAM DATE</label><input type="date" class="form-input" id="targetDate"/></div></div>'+
  '<div class="form-group" style="margin-bottom:16px;"><label class="form-label">HOURS PER DAY</label><select class="form-select" id="hpd" style="width:100%;padding:12px;">'+[2,3,4,5,6,8].map(h=>`<option value="${h}" ${h===4?'selected':''}>${h} hours/day</option>`).join('')+'</select></div>'+
  '<div class="form-group" style="margin-bottom:20px;"><label class="form-label">WEAK SUBJECTS (click to prioritize)</label><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;" id="wkSubs">'+SUBS.map(s=>`<button onclick="this.classList.toggle('ws');this.style.background=this.classList.contains('ws')?'rgba(0,212,255,0.1)':'transparent';this.style.borderColor=this.classList.contains('ws')?'var(--accent-cyan)':'var(--border-glow)';this.style.color=this.classList.contains('ws')?'var(--accent-cyan)':'var(--text-secondary)';" style="padding:6px 12px;border:1px solid var(--border-glow);border-radius:20px;background:transparent;color:var(--text-secondary);font-size:12px;cursor:pointer;">${s}</button>`).join('')+'</div></div>'+
  '<button class="btn btn-primary" style="width:100%;font-size:15px;padding:16px;" onclick="_gen()">&#128640; Generate Study Plan</button></div>';
  const d=new Date();document.getElementById('startDate').value=d.toISOString().split('T')[0];const t=new Date(d);t.setMonth(t.getMonth()+3);document.getElementById('targetDate').value=t.toISOString().split('T')[0];
}
window._gen=()=>{
  const start=document.getElementById('startDate').value,target=document.getElementById('targetDate').value,hpd=parseInt(document.getElementById('hpd').value)||4;
  const weak=[...document.querySelectorAll('#wkSubs button.ws')].map(b=>b.textContent);
  if(!start||!target){alert('Select dates.');return;}
  const days=Math.floor((new Date(target)-new Date(start))/(1000*60*60*24));
  if(days<14){alert('Allow at least 2 weeks.');return;}
  const pri=[...weak,...SUBS.filter(s=>!weak.includes(s))],dpS=Math.max(2,Math.floor(days/pri.length)),weeks=[];let d=new Date(start);
  for(let i=0;i<pri.length;i++){const wd=[];for(let j=0;j<dpS&&d<new Date(target);j++){wd.push({date:d.toISOString().split('T')[0],subject:pri[i],hours:hpd,done:false});d=new Date(d);d.setDate(d.getDate()+1);}if(wd.length)weeks.push({subject:pri[i],days:wd,priority:weak.includes(pri[i])?'high':'normal'});}
  _save({weeks,startDate:start,targetDate:target,hpd});_render();
};
function _schedule(root,plan){
  const today=new Date().toISOString().split('T')[0],tot=plan.weeks.reduce((a,w)=>a+w.days.length,0),don=plan.weeks.reduce((a,w)=>a+w.days.filter(d=>d.done).length,0),pct=tot?Math.round(don/tot*100):0;
  root.innerHTML='<div style="margin-bottom:20px;"><div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">'+
  '<div><div style="font-size:14px;font-weight:600;">'+don+' / '+tot+' days completed</div><div style="font-size:12px;color:var(--text-muted);">Target: '+plan.targetDate+' &middot; '+plan.hpd+'h/day</div></div>'+
  '<div style="display:flex;gap:8px;align-items:center;"><span style="font-family:var(--font-mono);font-size:22px;font-weight:700;color:var(--accent-cyan);">'+pct+'%</span>'+
  '<button class="btn btn-ghost btn-sm" onclick="if(confirm('Reset plan?')){localStorage.removeItem(''+PK+'');_render();}">&#8635; Reset</button></div></div>'+
  '<div style="background:rgba(255,255,255,0.05);border-radius:6px;height:8px;margin-top:10px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,var(--accent-cyan),var(--accent-green));border-radius:6px;"></div></div></div>'+
  '<div style="display:flex;flex-direction:column;gap:12px;">'+plan.weeks.map((w,wi)=>{const wd=w.days.filter(d=>d.done).length;return'<div style="background:var(--bg-card);border:1px solid var(--border-glow);border-radius:12px;padding:16px;">'+
  '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;cursor:pointer;" onclick="var el=document.getElementById('wd'+wi+'');el.style.display=el.style.display==='none'?'flex':'none';el.style.flexDirection='column';">'+
  '<div style="width:10px;height:10px;border-radius:50%;background:'+( w.priority==='high'?'var(--accent-red)':'var(--accent-cyan)')+';"></div>'+
  '<div style="font-size:14px;font-weight:600;flex:1;">'+w.subject+'</div>'+
  '<span style="font-size:12px;color:var(--text-muted);">'+wd+'/'+w.days.length+'</span>'+
  '<div style="background:rgba(255,255,255,0.05);border-radius:4px;height:4px;width:80px;overflow:hidden;"><div style="height:100%;width:'+(w.days.length?Math.round(wd/w.days.length*100):0)+'%;background:var(--accent-cyan);border-radius:4px;"></div></div></div>'+
  '<div id="wd'+wi+'" style="display:flex;flex-direction:column;gap:6px;">'+w.days.map((day,di)=>
  '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:'+(day.done?'rgba(0,255,136,0.04)':day.date===today?'rgba(0,212,255,0.06)':'transparent')+';border:1px solid '+(day.done?'rgba(0,255,136,0.2)':day.date===today?'rgba(0,212,255,0.2)':'var(--border-glow)')+';">'+
  '<input type="checkbox" '+(day.done?'checked':'')+' onchange="_tog('+wi+','+di+',this.checked)" style="accent-color:var(--accent-cyan);width:16px;height:16px;"/>'+
  '<span style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono);">'+day.date+'</span>'+
  '<span style="font-size:12px;flex:1;color:'+(day.done?'var(--accent-green)':'var(--text-primary)')+';">'+day.subject+'</span>'+
  (day.date===today?'<span style="font-size:10px;padding:2px 8px;border-radius:10px;background:rgba(0,212,255,0.1);color:var(--accent-cyan);border:1px solid rgba(0,212,255,0.3);">TODAY</span>':'')+
  '<span style="font-size:11px;color:var(--text-muted);">'+day.hours+'h</span></div>').join('')+'</div></div>';}).join('')+'</div>';
}
window._tog=(wi,di,done)=>{const p=_get();p.weeks[wi].days[di].done=done;_save(p);_schedule(document.getElementById('plannerRoot'),p);};
document.addEventListener('DOMContentLoaded',_render);