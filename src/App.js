import { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, onSnapshot } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────
//  🔧 INCOLLA QUI LA TUA CONFIG FIREBASE (vedi istruzioni)
// ─────────────────────────────────────────────────────────────
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDcnZyPdTpkFfVAIQXrtvkmDV5yqD1hR5w",
  authDomain: "studio-app-64066.firebaseapp.com",
  projectId: "studio-app-64066",
  storageBucket: "studio-app-64066.firebasestorage.app",
  messagingSenderId: "524367300993",
  appId: "1:524367300993:web:f3725231dd8cc2c8518080"
};// ─────────────────────────────────────────────────────────────

const CONFIG_OK = !Object.values(FIREBASE_CONFIG).includes("INCOLLA_QUI");
let db;
if (CONFIG_OK) {
  const app = initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);
}

const FONT_INJECT = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,500;0,600;1,300;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  :root{
    --bg:#0c0c0a;--surface:#141412;--card:#1a1a17;--card2:#202020;
    --border:#2a2a24;--border2:#353530;
    --accent:#c4622d;--accent-faint:rgba(196,98,45,0.12);
    --text:#ede8de;--text2:#9a9488;--text3:#5a5650;
    --green:#4a7c59;--blue:#4a6fa5;--gold:#b5892a;--r:10px;
  }
  body{background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif}
  ::-webkit-scrollbar{width:4px}
  ::-webkit-scrollbar-thumb{background:var(--border2);border-radius:2px}
  input,textarea,select{background:var(--card2);border:1px solid var(--border);border-radius:6px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:13px;padding:8px 12px;outline:none;transition:border .2s}
  input:focus,textarea:focus,select:focus{border-color:var(--accent)}
  input::placeholder,textarea::placeholder{color:var(--text3)}
  button{cursor:pointer;font-family:'DM Sans',sans-serif}
`;

const SUBJECT_COLORS = {
  'Matematica':'#c4622d','Fisica':'#4a7c59','Informatica':'#4a6fa5',
  'Storia':'#b5892a','Letteratura':'#8b5e83','Economia':'#5a8a8a',
  'Diritto':'#7a6a4a','Chimica':'#5a7a3a',
};
const SUBJECTS = Object.keys(SUBJECT_COLORS);
const todayStr = () => new Date().toISOString().split('T')[0];
const fmt = d => new Date(d+'T00:00:00').toLocaleDateString('it-IT',{day:'2-digit',month:'short'});
const fmtFull = d => new Date(d+'T00:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
const pad = n => String(n).padStart(2,'0');

const NAV = [
  {id:'dashboard',icon:'⌂',label:'Home'},
  {id:'tasks',icon:'✓',label:'Tasks'},
  {id:'calendar',icon:'◷',label:'Agenda'},
  {id:'pomodoro',icon:'◉',label:'Focus'},
  {id:'notes',icon:'≡',label:'Note'},
];

const INITIAL = {
  tasks:[
    {id:1,text:'Ripassare i limiti notevoli',subject:'Matematica',done:false,due:''},
    {id:2,text:'Leggere cap. 3 — Termodinamica',subject:'Fisica',done:false,due:''},
    {id:3,text:'Esercitazione sugli array',subject:'Informatica',done:true,due:''},
  ],
  events:[
    {id:1,title:'Esame Analisi I',date:'2026-06-12',subject:'Matematica'},
    {id:2,title:'Consegna relazione lab',date:'2026-05-10',subject:'Fisica'},
  ],
  notes:[
    {id:1,title:'Limiti notevoli',subject:'Matematica',content:'lim sen(x)/x = 1 per x→0\nlim (1+1/n)^n = e',updated:todayStr()},
  ],
};

/* ── Shared components ── */
const Dot = ({subject,size=8}) => <span style={{display:'inline-block',width:size,height:size,borderRadius:'50%',background:SUBJECT_COLORS[subject]||'#888',flexShrink:0}}/>;
const Badge = ({subject}) => { const c=SUBJECT_COLORS[subject]||'#888'; return <span style={{fontSize:10,padding:'2px 8px',borderRadius:20,background:c+'20',color:c,fontWeight:500,whiteSpace:'nowrap'}}>{subject}</span>; };
const Card = ({children,style:s,onClick}) => <div onClick={onClick} style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'var(--r)',padding:'16px 18px',...s}}>{children}</div>;
const Title = ({children}) => <h2 style={{fontFamily:'Cormorant Garamond,serif',fontSize:22,fontWeight:300,letterSpacing:'0.02em',marginBottom:16}}>{children}</h2>;
const Btn = ({onClick,children,style:s}) => <button onClick={onClick} style={{background:'var(--card)',border:'1px solid var(--border)',color:'var(--text2)',borderRadius:6,padding:'8px 14px',fontSize:13,...s}}>{children}</button>;

/* ── Setup / login screen ── */
function SetupScreen({onSave}) {
  const [code,setCode] = useState('');
  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div style={{maxWidth:400,width:'100%',padding:32}}>
        <div style={{width:48,height:48,borderRadius:12,background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:24}}>
          <span style={{color:'#fff',fontSize:24,fontFamily:'Cormorant Garamond,serif',fontWeight:600}}>S</span>
        </div>
        <h1 style={{fontFamily:'Cormorant Garamond,serif',fontSize:36,fontWeight:300,marginBottom:8}}>Studio</h1>
        <p style={{color:'var(--text2)',fontSize:14,lineHeight:1.7,marginBottom:28}}>
          Scegli un <strong style={{color:'var(--text)'}}>codice personale</strong> per sincronizzare i tuoi dati su tutti i dispositivi. Usalo sempre uguale per ritrovare tutto.
        </p>
        <label style={{fontSize:11,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--text3)',display:'block',marginBottom:8}}>Il tuo codice sync</label>
        <input
          value={code}
          onChange={e=>setCode(e.target.value.toLowerCase().replace(/\s/g,'-'))}
          onKeyDown={e=>e.key==='Enter'&&code.length>=3&&onSave(code)}
          placeholder="es. mario-rossi-unibo"
          style={{width:'100%',marginBottom:10,fontSize:14}}
        />
        <p style={{fontSize:12,color:'var(--text3)',marginBottom:20}}>Minimo 3 caratteri. Evita informazioni sensibili — chiunque conosca il codice può accedere.</p>
        <button
          onClick={()=>code.length>=3&&onSave(code)}
          style={{width:'100%',background:code.length>=3?'var(--accent)':'var(--card2)',color:code.length>=3?'#fff':'var(--text3)',border:'none',borderRadius:8,padding:'13px',fontSize:14,fontWeight:500,transition:'all .2s'}}
        >
          Inizia →
        </button>
      </div>
    </div>
  );
}

/* ── Dashboard ── */
function Dashboard({tasks,events,setView}) {
  const t=todayStr(), now=new Date(t+'T00:00:00');
  const pending=tasks.filter(x=>!x.done);
  const upcoming=events.filter(e=>e.date>=t).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const diff=d=>Math.ceil((new Date(d+'T00:00:00')-now)/86400000);
  return (
    <div>
      <div style={{marginBottom:32}}>
        <p style={{color:'var(--text3)',fontSize:12,letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:4}}>{new Date().toLocaleDateString('it-IT',{weekday:'long'})}</p>
        <h1 style={{fontFamily:'Cormorant Garamond,serif',fontSize:42,fontWeight:300,lineHeight:1.1}}>{new Date().toLocaleDateString('it-IT',{day:'numeric',month:'long'})}</h1>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:28}}>
        {[{label:'Da fare',v:pending.length,c:'var(--accent)'},{label:'Fatti oggi',v:tasks.filter(x=>x.done).length,c:'var(--green)'},{label:'Scadenze',v:upcoming.length,c:'var(--blue)'}].map(m=>(
          <div key={m.label} style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'var(--r)',padding:'14px 16px'}}>
            <p style={{fontSize:11,color:'var(--text3)',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:6}}>{m.label}</p>
            <p style={{fontSize:28,fontFamily:'Cormorant Garamond,serif',fontWeight:500,color:m.c}}>{m.v}</p>
          </div>
        ))}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <p style={{fontSize:11,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--text3)'}}>In sospeso</p>
            <button onClick={()=>setView('tasks')} style={{background:'none',border:'none',color:'var(--accent)',fontSize:11}}>Vedi tutto →</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {pending.slice(0,4).map(t=>(
              <Card key={t.id} style={{padding:'10px 14px'}}>
                <div style={{display:'flex',alignItems:'center',gap:10}}><Dot subject={t.subject}/><p style={{fontSize:13,flex:1}}>{t.text}</p><Badge subject={t.subject}/></div>
              </Card>
            ))}
            {pending.length===0&&<p style={{color:'var(--text3)',fontSize:13}}>Tutto fatto! 🎉</p>}
          </div>
        </div>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <p style={{fontSize:11,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--text3)'}}>Prossime scadenze</p>
            <button onClick={()=>setView('calendar')} style={{background:'none',border:'none',color:'var(--accent)',fontSize:11}}>Agenda →</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {upcoming.map(e=>{const d=diff(e.date),c=SUBJECT_COLORS[e.subject]||'#888';return(
              <Card key={e.id} style={{padding:'10px 14px',borderLeft:`3px solid ${c}`}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                  <div><p style={{fontSize:13,marginBottom:2}}>{e.title}</p><p style={{fontSize:11,color:'var(--text3)'}}>{fmt(e.date)}</p></div>
                  <span style={{fontSize:11,padding:'2px 8px',borderRadius:20,background:d<=7?'rgba(196,98,45,0.15)':'var(--card2)',color:d<=7?'var(--accent)':'var(--text3)',whiteSpace:'nowrap'}}>{d===0?'Oggi':d===1?'Domani':`fra ${d}g`}</span>
                </div>
              </Card>
            );})}
            {upcoming.length===0&&<p style={{color:'var(--text3)',fontSize:13}}>Nessuna scadenza imminente</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Tasks ── */
function Tasks({tasks,setTasks}) {
  const [filter,setFilter]=useState('all');
  const [newText,setNewText]=useState('');
  const [newSubj,setNewSubj]=useState(SUBJECTS[0]);
  const [newDue,setNewDue]=useState('');
  const add=()=>{if(!newText.trim())return;setTasks(p=>[...p,{id:Date.now(),text:newText.trim(),subject:newSubj,done:false,due:newDue}]);setNewText('');setNewDue('');};
  const toggle=id=>setTasks(p=>p.map(t=>t.id===id?{...t,done:!t.done}:t));
  const remove=id=>setTasks(p=>p.filter(t=>t.id!==id));
  const activeSubs=[...new Set(tasks.map(t=>t.subject))];
  const filtered=tasks.filter(t=>filter==='pending'?!t.done:filter==='done'?t.done:SUBJECTS.includes(filter)?t.subject===filter:true);
  return (
    <div>
      <Title>Checklist</Title>
      <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
        {['all','pending','done',...activeSubs].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{padding:'5px 12px',borderRadius:20,fontSize:12,border:'1px solid',borderColor:filter===f?'var(--accent)':'var(--border)',background:filter===f?'var(--accent-faint)':'transparent',color:filter===f?'var(--accent)':'var(--text2)',display:'flex',alignItems:'center',gap:6}}>
            {SUBJECTS.includes(f)&&<Dot subject={f} size={6}/>}
            {f==='all'?'Tutti':f==='pending'?'Da fare':f==='done'?'Fatti':f}
          </button>
        ))}
      </div>
      <Card style={{marginBottom:16}}>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <input value={newText} onChange={e=>setNewText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} placeholder="Nuovo task..." style={{flex:'1 1 180px',minWidth:140}}/>
          <select value={newSubj} onChange={e=>setNewSubj(e.target.value)}>{SUBJECTS.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <input type="date" value={newDue} onChange={e=>setNewDue(e.target.value)} style={{width:140}}/>
          <button onClick={add} style={{background:'var(--accent)',color:'#fff',border:'none',borderRadius:6,padding:'8px 16px',fontSize:13,fontWeight:500}}>+ Aggiungi</button>
        </div>
      </Card>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {filtered.length===0&&<p style={{color:'var(--text3)',fontSize:13,padding:'20px 0'}}>Nessun task.</p>}
        {filtered.map(t=>(
          <div key={t.id} style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:8,padding:'12px 14px',display:'flex',alignItems:'center',gap:12,opacity:t.done?0.5:1,transition:'opacity .2s'}}>
            <button onClick={()=>toggle(t.id)} style={{width:20,height:20,borderRadius:4,border:`1.5px solid ${t.done?'var(--accent)':'var(--border2)'}`,background:t.done?'var(--accent)':'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,padding:0}}>
              {t.done&&<span style={{color:'#fff',fontSize:11,lineHeight:1}}>✓</span>}
            </button>
            <Dot subject={t.subject}/>
            <span style={{flex:1,fontSize:14,textDecoration:t.done?'line-through':'none'}}>{t.text}</span>
            <Badge subject={t.subject}/>
            {t.due&&<span style={{fontSize:11,color:'var(--text3)'}}>{fmt(t.due)}</span>}
            <button onClick={()=>remove(t.id)} style={{background:'none',border:'none',color:'var(--text3)',fontSize:16,lineHeight:1}}>×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Calendar ── */
function CalendarView({events,setEvents}) {
  const [year,setYear]=useState(new Date().getFullYear());
  const [month,setMonth]=useState(new Date().getMonth());
  const [newTitle,setNewTitle]=useState('');
  const [newDate,setNewDate]=useState('');
  const [newSubj,setNewSubj]=useState(SUBJECTS[0]);
  const [selected,setSelected]=useState(null);
  const t=todayStr();
  const firstDay=new Date(year,month,1).getDay();
  const daysInMonth=new Date(year,month+1,0).getDate();
  const start=firstDay===0?6:firstDay-1;
  const ms=`${year}-${pad(month+1)}`;
  const evDay=d=>events.filter(e=>e.date===`${ms}-${pad(d)}`);
  const addEvent=()=>{if(!newTitle.trim()||!newDate)return;setEvents(p=>[...p,{id:Date.now(),title:newTitle.trim(),date:newDate,subject:newSubj}]);setNewTitle('');setNewDate('');};
  const remove=id=>setEvents(p=>p.filter(e=>e.id!==id));
  const nav=dir=>{let m=month+dir,y=year;if(m<0){m=11;y--;}if(m>11){m=0;y++;}setMonth(m);setYear(y);};
  const MONTHS=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  const DAYS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
  const upcoming=events.filter(e=>e.date>=t).sort((a,b)=>a.date.localeCompare(b.date));
  return (
    <div>
      <Title>Agenda</Title>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
            <Btn onClick={()=>nav(-1)}>←</Btn>
            <h3 style={{fontFamily:'Cormorant Garamond,serif',fontSize:20,fontWeight:400}}>{MONTHS[month]} {year}</h3>
            <Btn onClick={()=>nav(1)}>→</Btn>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:2}}>
            {DAYS.map(d=><div key={d} style={{textAlign:'center',fontSize:11,color:'var(--text3)',padding:'6px 0',letterSpacing:'0.06em'}}>{d}</div>)}
            {Array.from({length:start}).map((_,i)=><div key={`e${i}`}/>)}
            {Array.from({length:daysInMonth},(_,i)=>i+1).map(d=>{
              const ds=`${ms}-${pad(d)}`,evs=evDay(d),isToday=ds===t,isSel=selected===ds;
              return(
                <div key={d} onClick={()=>setSelected(isSel?null:ds)} style={{minHeight:50,padding:'6px 4px 4px',borderRadius:6,cursor:'pointer',background:isSel?'var(--accent-faint)':isToday?'rgba(255,255,255,0.04)':'transparent',border:`1px solid ${isSel?'var(--accent)':isToday?'var(--border2)':'var(--border)'}`,transition:'all .15s'}}>
                  <p style={{fontSize:12,fontWeight:isToday?600:400,color:isToday?'var(--accent)':'var(--text2)',textAlign:'center',marginBottom:3}}>{d}</p>
                  <div style={{display:'flex',flexWrap:'wrap',gap:2,justifyContent:'center'}}>
                    {evs.map(e=><div key={e.id} style={{width:6,height:6,borderRadius:'50%',background:SUBJECT_COLORS[e.subject]||'var(--accent)'}} title={e.title}/>)}
                  </div>
                </div>
              );
            })}
          </div>
          {selected&&(
            <Card style={{marginTop:12}}>
              <p style={{fontSize:11,color:'var(--text3)',marginBottom:8}}>{fmtFull(selected)}</p>
              {evDay(parseInt(selected.split('-')[2])).length===0
                ?<p style={{fontSize:13,color:'var(--text3)'}}>Nessun evento</p>
                :evDay(parseInt(selected.split('-')[2])).map(e=>(
                  <div key={e.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}><Dot subject={e.subject}/><span style={{fontSize:13}}>{e.title}</span></div>
                    <button onClick={()=>remove(e.id)} style={{background:'none',border:'none',color:'var(--text3)',fontSize:16}}>×</button>
                  </div>
                ))
              }
            </Card>
          )}
        </div>
        <div>
          <Card style={{marginBottom:16}}>
            <p style={{fontSize:11,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>Nuovo evento</p>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Titolo..." style={{width:'100%'}}/>
              <input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)} style={{width:'100%'}}/>
              <select value={newSubj} onChange={e=>setNewSubj(e.target.value)} style={{width:'100%'}}>{SUBJECTS.map(s=><option key={s} value={s}>{s}</option>)}</select>
              <button onClick={addEvent} style={{background:'var(--accent)',color:'#fff',border:'none',borderRadius:6,padding:'9px',fontSize:13,fontWeight:500}}>+ Aggiungi</button>
            </div>
          </Card>
          <p style={{fontSize:11,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--text3)',marginBottom:10}}>Prossimi</p>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {upcoming.slice(0,6).map(e=>{const c=SUBJECT_COLORS[e.subject]||'#888';return(
              <div key={e.id} style={{background:'var(--card)',border:'1px solid var(--border)',borderLeft:`3px solid ${c}`,borderRadius:8,padding:'10px 12px',display:'flex',justifyContent:'space-between'}}>
                <div><p style={{fontSize:13,marginBottom:2}}>{e.title}</p><p style={{fontSize:11,color:'var(--text3)'}}>{fmt(e.date)}</p></div>
                <button onClick={()=>remove(e.id)} style={{background:'none',border:'none',color:'var(--text3)',fontSize:16}}>×</button>
              </div>
            );})}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Pomodoro ── */
function Pomodoro() {
  const MODES={work:25*60,shortBreak:5*60,longBreak:15*60};
  const [mode,setMode]=useState('work');
  const [time,setTime]=useState(MODES['work']);
  const [running,setRunning]=useState(false);
  const [sessions,setSessions]=useState(0);
  const [subject,setSubject]=useState(SUBJECTS[0]);
  const ref=useRef(null);
  useEffect(()=>{
    if(running){ref.current=setInterval(()=>setTime(t=>{if(t<=1){clearInterval(ref.current);setRunning(false);if(mode==='work')setSessions(s=>s+1);return 0;}return t-1;}),1000);}
    else clearInterval(ref.current);
    return()=>clearInterval(ref.current);
  },[running,mode]);
  const switchMode=m=>{setMode(m);setTime(MODES[m]);setRunning(false);};
  const r=90,circ=2*Math.PI*r,dash=circ*(1-(MODES[mode]-time)/MODES[mode]);
  return (
    <div style={{maxWidth:480,margin:'0 auto'}}>
      <Title>Focus Timer</Title>
      <div style={{display:'flex',gap:8,marginBottom:32}}>
        {[['work','Studio'],['shortBreak','Pausa'],['longBreak','Lunga pausa']].map(([m,label])=>(
          <button key={m} onClick={()=>switchMode(m)} style={{flex:1,padding:'8px',borderRadius:8,fontSize:12,border:`1px solid ${mode===m?'var(--accent)':'var(--border)'}`,background:mode===m?'var(--accent-faint)':'var(--card)',color:mode===m?'var(--accent)':'var(--text2)'}}>{label}</button>
        ))}
      </div>
      <div style={{display:'flex',justifyContent:'center',marginBottom:32}}>
        <div style={{position:'relative',width:220,height:220}}>
          <svg width={220} height={220} style={{transform:'rotate(-90deg)'}}>
            <circle cx={110} cy={110} r={r} fill="none" stroke="var(--border)" strokeWidth={3}/>
            <circle cx={110} cy={110} r={r} fill="none" stroke="var(--accent)" strokeWidth={3} strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round" style={{transition:running?'stroke-dashoffset 1s linear':'none'}}/>
          </svg>
          <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
            <span style={{fontFamily:'Cormorant Garamond,serif',fontSize:52,fontWeight:300,lineHeight:1}}>{pad(Math.floor(time/60))}:{pad(time%60)}</span>
            <span style={{fontSize:11,color:'var(--text3)',letterSpacing:'0.1em',textTransform:'uppercase',marginTop:6}}>{mode==='work'?'Studio':'Pausa'}</span>
          </div>
        </div>
      </div>
      <div style={{display:'flex',gap:10,justifyContent:'center',marginBottom:28}}>
        <Btn onClick={()=>{setTime(MODES[mode]);setRunning(false);}}>Reset</Btn>
        <button onClick={()=>setRunning(r=>!r)} style={{background:running?'var(--card)':'var(--accent)',border:running?'1px solid var(--border2)':'none',color:running?'var(--text)':'#fff',borderRadius:8,padding:'10px 40px',fontSize:14,fontWeight:500,minWidth:140}}>
          {running?'⏸ Pausa':'▶ Inizia'}
        </button>
      </div>
      <Card>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <p style={{fontSize:11,color:'var(--text3)',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:4}}>Sessioni oggi</p>
            <p style={{fontFamily:'Cormorant Garamond,serif',fontSize:32,fontWeight:300,color:'var(--accent)'}}>{sessions}</p>
          </div>
          <div style={{display:'flex',gap:4}}>{Array.from({length:Math.max(sessions,4)}).map((_,i)=><div key={i} style={{width:10,height:10,borderRadius:'50%',background:i<sessions?'var(--accent)':'var(--border2)'}}/>)}</div>
        </div>
        <div style={{marginTop:14,paddingTop:14,borderTop:'1px solid var(--border)'}}>
          <p style={{fontSize:11,color:'var(--text3)',marginBottom:8}}>Stai studiando</p>
          <select value={subject} onChange={e=>setSubject(e.target.value)} style={{width:'100%'}}>{SUBJECTS.map(s=><option key={s} value={s}>{s}</option>)}</select>
        </div>
      </Card>
    </div>
  );
}

/* ── Notes ── */
function Notes({notes,setNotes}) {
  const [selected,setSelected]=useState(notes[0]?.id||null);
  const [filterSub,setFilterSub]=useState('all');
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState({title:'',subject:SUBJECTS[0],content:''});
  const current=notes.find(n=>n.id===selected);
  const filtered=filterSub==='all'?notes:notes.filter(n=>n.subject===filterSub);
  const activeSubs=[...new Set(notes.map(n=>n.subject))];
  const createNote=()=>{const n={id:Date.now(),title:'Nuova nota',subject:SUBJECTS[0],content:'',updated:todayStr()};setNotes(p=>[n,...p]);setSelected(n.id);setEditing(true);setDraft({title:n.title,subject:n.subject,content:n.content});};
  const saveNote=()=>{setNotes(p=>p.map(n=>n.id===selected?{...n,...draft,updated:todayStr()}:n));setEditing(false);};
  const deleteNote=id=>{setNotes(p=>p.filter(n=>n.id!==id));if(selected===id)setSelected(notes.find(n=>n.id!==id)?.id||null);};
  return (
    <div>
      <Title>Note</Title>
      <div style={{display:'grid',gridTemplateColumns:'220px 1fr',gap:16,minHeight:400}}>
        <div>
          <div style={{display:'flex',gap:8,marginBottom:10}}>
            <select value={filterSub} onChange={e=>setFilterSub(e.target.value)} style={{flex:1,fontSize:12,padding:'5px 8px'}}>
              <option value="all">Tutte</option>
              {activeSubs.map(s=><option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={createNote} style={{background:'var(--accent)',border:'none',color:'#fff',borderRadius:6,padding:'5px 10px',fontSize:13}}>+</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:4}}>
            {filtered.map(n=>(
              <div key={n.id} onClick={()=>{setSelected(n.id);setEditing(false);}} style={{padding:'10px 12px',borderRadius:8,cursor:'pointer',background:selected===n.id?'var(--accent-faint)':'var(--card)',border:`1px solid ${selected===n.id?'var(--accent)':'var(--border)'}`}}>
                <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:3}}><Dot subject={n.subject} size={6}/><p style={{fontSize:13,fontWeight:500,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{n.title}</p></div>
                <p style={{fontSize:11,color:'var(--text3)'}}>{n.updated}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          {!current&&!editing?(
            <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'var(--text3)',fontSize:14}}>Seleziona o crea una nota</div>
          ):editing?(
            <Card style={{height:'100%',display:'flex',flexDirection:'column',gap:10}}>
              <div style={{display:'flex',gap:8}}>
                <input value={draft.title} onChange={e=>setDraft(d=>({...d,title:e.target.value}))} placeholder="Titolo..." style={{flex:1,fontSize:15,fontWeight:500}}/>
                <select value={draft.subject} onChange={e=>setDraft(d=>({...d,subject:e.target.value}))}>{SUBJECTS.map(s=><option key={s} value={s}>{s}</option>)}</select>
              </div>
              <textarea value={draft.content} onChange={e=>setDraft(d=>({...d,content:e.target.value}))} placeholder="Scrivi qui..." style={{flex:1,resize:'none',minHeight:280,lineHeight:1.7,fontSize:14}}/>
              <div style={{display:'flex',gap:8}}>
                <button onClick={saveNote} style={{background:'var(--accent)',color:'#fff',border:'none',borderRadius:6,padding:'8px 20px',fontSize:13,fontWeight:500}}>Salva</button>
                <Btn onClick={()=>setEditing(false)}>Annulla</Btn>
              </div>
            </Card>
          ):(
            <Card style={{height:'100%',display:'flex',flexDirection:'column'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
                <div>
                  <h3 style={{fontFamily:'Cormorant Garamond,serif',fontSize:22,fontWeight:500,marginBottom:6}}>{current.title}</h3>
                  <div style={{display:'flex',gap:8,alignItems:'center'}}><Badge subject={current.subject}/><span style={{fontSize:11,color:'var(--text3)'}}>aggiornata {current.updated}</span></div>
                </div>
                <div style={{display:'flex',gap:6}}>
                  <Btn onClick={()=>{setDraft({title:current.title,subject:current.subject,content:current.content});setEditing(true);}}>Modifica</Btn>
                  <button onClick={()=>deleteNote(current.id)} style={{background:'none',border:'1px solid var(--border)',color:'var(--text3)',borderRadius:6,padding:'6px 10px',fontSize:13}}>×</button>
                </div>
              </div>
              <div style={{flex:1,borderTop:'1px solid var(--border)',paddingTop:14,overflowY:'auto'}}>
                <pre style={{fontFamily:'DM Sans,sans-serif',fontSize:14,lineHeight:1.8,color:'var(--text2)',whiteSpace:'pre-wrap',wordBreak:'break-word'}}>{current.content||<span style={{color:'var(--text3)'}}>Nota vuota.</span>}</pre>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── MAIN ── */
export default function App() {
  const [syncCode,setSyncCode]=useState(()=>localStorage.getItem('studioCodice')||'');
  const [view,setView]=useState('dashboard');
  const [tasks,setTasksRaw]=useState(INITIAL.tasks);
  const [events,setEventsRaw]=useState(INITIAL.events);
  const [notes,setNotesRaw]=useState(INITIAL.notes);
  const [syncStatus,setSyncStatus]=useState('idle');
  const saveTimer=useRef(null);
  const loaded=useRef(false);

  const handleSyncCode=code=>{localStorage.setItem('studioCodice',code);setSyncCode(code);};

  // Realtime listener
  useEffect(()=>{
    if(!syncCode||!CONFIG_OK)return;
    loaded.current=false;
    const unsub=onSnapshot(doc(db,'users',syncCode),snap=>{
      if(snap.exists()){
        const d=snap.data();
        if(d.tasks)setTasksRaw(d.tasks);
        if(d.events)setEventsRaw(d.events);
        if(d.notes)setNotesRaw(d.notes);
      }
      loaded.current=true;
      setSyncStatus('ok');
    },()=>setSyncStatus('error'));
    return unsub;
  },[syncCode]);

  // Debounced save
  const save=useCallback((t,e,n)=>{
    if(!syncCode||!CONFIG_OK||!loaded.current)return;
    setSyncStatus('syncing');
    clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(async()=>{
      try{await setDoc(doc(db,'users',syncCode),{tasks:t,events:e,notes:n,updatedAt:new Date().toISOString()});setSyncStatus('ok');}
      catch{setSyncStatus('error');}
    },1500);
  },[syncCode]);

  // Wrapped setters
  const setTasks=useCallback(fn=>setTasksRaw(prev=>{const next=typeof fn==='function'?fn(prev):fn;save(next,events,notes);return next;}),[save,events,notes]);
  const setEvents=useCallback(fn=>setEventsRaw(prev=>{const next=typeof fn==='function'?fn(prev):fn;save(tasks,next,notes);return next;}),[save,tasks,notes]);
  const setNotes=useCallback(fn=>setNotesRaw(prev=>{const next=typeof fn==='function'?fn(prev):fn;save(tasks,events,next);return next;}),[save,tasks,events]);

  const pending=tasks.filter(t=>!t.done).length;
  const syncDot={idle:'var(--text3)',syncing:'var(--gold)',ok:'var(--green)',error:'#c44444'}[syncStatus];

  if(!syncCode||!CONFIG_OK) return (<><style>{FONT_INJECT}</style><SetupScreen onSave={handleSyncCode}/></>);

  return (
    <>
      <style>{FONT_INJECT}</style>
      <div style={{display:'flex',minHeight:'100vh',background:'var(--bg)'}}>
        <div style={{width:64,flexShrink:0,background:'var(--surface)',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',alignItems:'center',paddingTop:20,gap:4,position:'sticky',top:0,height:'100vh'}}>
          <div style={{width:32,height:32,borderRadius:8,background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:24}}>
            <span style={{color:'#fff',fontSize:16,fontFamily:'Cormorant Garamond,serif',fontWeight:600}}>S</span>
          </div>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>setView(n.id)} title={n.label} style={{width:44,height:44,borderRadius:10,border:'none',background:view===n.id?'var(--accent-faint)':'transparent',color:view===n.id?'var(--accent)':'var(--text3)',fontSize:18,display:'flex',alignItems:'center',justifyContent:'center',position:'relative',transition:'all .15s'}}>
              {n.icon}
              {n.id==='tasks'&&pending>0&&<span style={{position:'absolute',top:6,right:6,width:8,height:8,borderRadius:'50%',background:'var(--accent)'}}/>}
            </button>
          ))}
          <div style={{marginTop:'auto',marginBottom:16,display:'flex',flexDirection:'column',alignItems:'center',gap:10}}>
            <div title={`Sync: ${syncStatus}`} style={{width:8,height:8,borderRadius:'50%',background:syncDot,transition:'background .4s'}}/>
            <button onClick={()=>{if(window.confirm('Cambia codice sync e ricarica?')){localStorage.removeItem('studioCodice');window.location.reload();}}} title={`Codice: ${syncCode}\nClicca per cambiare`} style={{width:36,height:36,borderRadius:'50%',background:'var(--card2)',border:'1px solid var(--border2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,color:'var(--text3)'}}>⇄</button>
          </div>
        </div>
        <div style={{flex:1,padding:'32px 36px',overflowY:'auto',maxWidth:920}}>
          {view==='dashboard'&&<Dashboard tasks={tasks} events={events} setView={setView}/>}
          {view==='tasks'&&<Tasks tasks={tasks} setTasks={setTasks}/>}
          {view==='calendar'&&<CalendarView events={events} setEvents={setEvents}/>}
          {view==='pomodoro'&&<Pomodoro/>}
          {view==='notes'&&<Notes notes={notes} setNotes={setNotes}/>}
        </div>
      </div>
    </>
  );
}