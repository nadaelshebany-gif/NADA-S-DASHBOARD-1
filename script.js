'use strict';
const $=id=>document.getElementById(id);
const KEY='nada_lime_analytics_v3';
const today=()=>localDate(new Date());
function localDate(d){const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;}
const uid=()=>window.crypto?.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`;
const defaults=()=>({tasks:[],habits:['الصلاة في وقتها','قراءة القرآن','تمارين أو مشي','أكل صحي','تعلم الإنجليزية','تعلم الألمانية','تعلم AI Automation','تعلم Fashion Design','مذاكرة الكلية','إنجاز مهام الشغل'].map(title=>({id:uid(),title,doneDates:[]})),deposits:[],focusByDate:{},theme:'dark',pomodoro:{remaining:1500,runningAt:null}});
let state;
try{const raw=JSON.parse(localStorage.getItem(KEY));state=raw&&Array.isArray(raw.tasks)&&Array.isArray(raw.habits)&&Array.isArray(raw.deposits)?{...defaults(),...raw}:defaults();}catch{state=defaults();}
let taskFilter='today',toastTimer=null,searchTerm='',insightRange='day';
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function num(n){return Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});}
function egp(n){return `${num(n)} ج.م`;}
function dateLabel(d){return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});}
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
function isDone(t){return t.status==='done';}
function taskRemaining(t){if(t.status==='done')return 0;if(t.runningAt)return Math.max(0,t.remaining-Math.floor((Date.now()-t.runningAt)/1000));return Math.max(0,t.remaining);}
function refreshTimers(){let changed=false;state.tasks.forEach(t=>{if(t.runningAt&&taskRemaining(t)<=0){t.remaining=0;t.runningAt=null;t.status='done';t.completedAt=Date.now();state.focusByDate[t.date]=(state.focusByDate[t.date]||0)+t.duration;changed=true;toast(`اكتملت مهمة ${t.title} 🎉`);}});if(changed)save();}
function totalDeposits(list=state.deposits){return list.reduce((s,d)=>s+Number(d.amount),0);}
function todayTasks(){return state.tasks.filter(t=>t.date===today());}
function habitsDone(){return state.habits.filter(h=>h.doneDates.includes(today())).length;}
function setTheme(theme){state.theme=theme;document.documentElement.dataset.theme=theme;$('themeToggle').textContent=theme==='dark'?'☼':'☾';document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#10130d':'#f2f4ed';save();}
function showView(name){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));const labels={overview:'نظرة عامة',tasks:'المهام والتركيز',habits:'العادات اليومية',savings:'التحويشة',insights:'التحليلات'};$('viewTitle').textContent=labels[name];$('sidebar').classList.remove('open');if(name==='insights')renderInsights();if(name==='savings')renderDeposits();}
function taskHTML(t){const done=isDone(t),remaining=taskRemaining(t);return `<div class="task-row ${done?'done':''}" data-task-id="${t.id}"><button class="task-check" data-task-action="done" title="تحديد الإنجاز">${done?'✓':''}</button><div class="task-meta"><b>${esc(t.title)}</b><small>${esc(t.category)} · ${t.duration} دقيقة · ${dateLabel(t.date)}</small></div><span class="task-timer">${t.runningAt?clock(remaining):done?'DONE':'متوقف'}</span><div class="task-actions">${!done?`<button class="mini-action" data-task-action="timer" title="${t.runningAt?'إيقاف':'بدء'}">${t.runningAt?'Ⅱ':'▶'}</button>`:''}<button class="mini-action" data-task-action="delete" title="حذف">×</button></div></div>`;}
function clock(sec){sec=Math.max(0,Math.floor(sec));return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
function renderTasks(){let todayList=todayTasks().sort((a,b)=>a.createdAt-b.createdAt);let overview=todayList.filter(t=>!searchTerm||t.title.toLowerCase().includes(searchTerm));$('overviewTaskList').innerHTML=overview.slice(0,5).map(taskHTML).join('');$('overviewTaskEmpty').classList.toggle('hidden',overview.length>0);
let list=state.tasks.filter(t=>{if(searchTerm&&!t.title.toLowerCase().includes(searchTerm))return false;if(taskFilter==='today')return t.date===today();if(taskFilter==='active')return !isDone(t);if(taskFilter==='done')return isDone(t);return true;}).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);$('fullTaskList').innerHTML=list.map(taskHTML).join('');$('fullTaskEmpty').classList.toggle('hidden',list.length>0);$('taskCountLabel').textContent=`${list.length} مهمة`;}
function renderHabits(){let done=habitsDone(),total=state.habits.length,pct=total?Math.round(done/total*100):0;$('habitRing').style.setProperty('--progress',`${pct*3.6}deg`);$('ringPercent').textContent=pct+'%';$('routineCount').textContent=`${done} / ${total}`;$('metricHabits').innerHTML=`${pct}<span class="unit">%</span>`;$('metricHabitCount').textContent=`${done} من ${total}`;$('metricHabitBar').style.width=pct+'%';$('habitOverviewPercent').textContent=pct+'%';$('habitOverviewBar').style.width=pct+'%';$('habitOverviewTitle').textContent=pct===100&&total?'ممتاز! أنجزتِ كل عاداتك':'تقدمك اليوم';$('habitOverviewText').textContent=`أنجزتِ ${done} من ${total} عادة. كل خطوة بتفرق.`;
const mini=state.habits.slice(0,6);$('overviewHabitList').innerHTML=mini.map(h=>`<div class="routine-mini ${h.doneDates.includes(today())?'done':''}"><i></i>${esc(h.title)}</div>`).join('');
$('habitGrid').innerHTML=state.habits.map(h=>{let d=h.doneDates.includes(today());return `<div class="habit-card ${d?'done':''}"><button class="task-check" data-habit-toggle="${h.id}">${d?'✓':''}</button><span>${esc(h.title)}</span><button class="habit-delete" data-habit-delete="${h.id}" title="حذف العادة">×</button></div>`;}).join('');}
function rangeDates(range){let labels=[],keys=[];if(range==='year'){for(let i=11;i>=0;i--){let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);keys.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);labels.push(d.toLocaleDateString('ar-EG',{month:'short'}));}}else{let days=range==='month'?30:range==='week'?7:1;for(let i=days-1;i>=0;i--){let d=new Date();d.setDate(d.getDate()-i);keys.push(localDate(d));labels.push(range==='month'?String(d.getDate()):range==='week'?d.toLocaleDateString('ar-EG',{weekday:'short'}):'اليوم');}}return {keys,labels};}
function periodStart(range){let d=new Date();d.setHours(0,0,0,0);if(range==='week')d.setDate(d.getDate()-6);else if(range==='month')d.setDate(d.getDate()-29);else if(range==='year'){d=new Date(d.getFullYear(),0,1);}return d;}
function inSelectedPeriod(date,range){let d=new Date(date+'T12:00:00'),start=periodStart(range),end=new Date();end.setHours(23,59,59,999);return d>=start&&d<=end;}
function depositsByRange(range){return state.deposits.filter(d=>inSelectedPeriod(d.date,range));}
function chartMarkup(range,large=false){let {keys,labels}=rangeDates(range);let vals=keys.map(k=>state.deposits.filter(d=>range==='year'?d.date.startsWith(k):d.date===k).reduce((s,d)=>s+Number(d.amount),0));let max=Math.max(...vals,1);return vals.map((v,i)=>`<div class="bar-item"><span class="bar-value">${v?num(v):''}</span><div class="bar-fill" style="height:${Math.max(v?4:2,(v/max)*(large?145:83))}px"></div><span class="bar-label">${labels[i]}</span></div>`).join('');}
function renderNowTask(){
    const now = new Date();
    $('nowClock').textContent = now.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false});

    const scheduled = todayTasks()
        .filter(t => t.startTime && !isDone(t) && Number(t.duration) > 0)
        .map(t => {
            const start = new Date(`${t.date}T${t.startTime}:00`);
            const end = new Date(start.getTime() + Number(t.duration) * 60000);
            return {...t, start, end};
        })
        .filter(t => !Number.isNaN(t.start.getTime()))
        .sort((a,b) => a.start - b.start);

    const current = scheduled.find(t => now >= t.start && now < t.end);
    const next = scheduled.find(t => t.start > now);
    const task = current || next;

    if (!task) {
        $('nowTaskStatus').textContent = 'المهمة الحالية / التالية';
        $('nowTaskTitle').textContent = 'استمتعي بيومك ✨';
        $('nowTaskCountdownLabel').textContent = 'لا توجد مهمة مجدولة';
        $('nowTaskCountdown').textContent = '--:--:--';
        $('nowTaskTime').textContent = '';
        $('nowTaskProgress').style.width = '0%';
        return;
    }

    const remaining = Math.max(0, Math.floor(((current ? task.end : task.start) - now) / 1000));
    const hh = String(Math.floor(remaining / 3600)).padStart(2, '0');
    const mm = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
    const ss = String(remaining % 60).padStart(2, '0');
    const endTime = task.end.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', hour12:false});

    $('nowTaskStatus').textContent = current ? 'المهمة الحالية' : 'المهمة القادمة';
    $('nowTaskTitle').textContent = task.title;
    $('nowTaskCountdownLabel').textContent = current ? 'المتبقي على النهاية' : 'تبدأ بعد';
    $('nowTaskCountdown').textContent = `${hh}:${mm}:${ss}`;
    $('nowTaskTime').textContent = `${task.startTime} – ${endTime}`;

    const progress = current ? ((now - task.start) / (Number(task.duration) * 60000)) * 100 : 0;
    $('nowTaskProgress').style.width = `${Math.min(100, Math.max(0, progress))}%`;
}

function renderOverview(){let list=todayTasks(),done=list.filter(isDone).length,pct=list.length?Math.round(done/list.length*100):0,focus=state.focusByDate[today()]||0,total=totalDeposits(),todayDep=state.deposits.filter(d=>d.date===today()).reduce((s,d)=>s+d.amount,0);$('metricTasks').textContent=list.length;$('metricDone').textContent=`${done} مكتملة`;$('metricTaskBar').style.width=pct+'%';$('metricFocus').innerHTML=`${focus}<span class="unit">د</span>`;$('metricFocusBar').style.width=Math.min(100,focus/180*100)+'%';$('metricSavings').innerHTML=`${num(total)} <span class="unit">ج.م</span>`;$('metricSavingsToday').textContent=`+${num(todayDep)} اليوم`;$('metricSavingsBar').style.width=(total?Math.min(100,total/5000*100):0)+'%';let range=$('overviewSavingsRange').value,dep=depositsByRange(range);$('overviewChartTotal').textContent=egp(totalDeposits(dep));$('overviewSavingsChart').innerHTML=chartMarkup(range);renderNowTask();renderHabits();}
function periodMatch(date,period){let d=new Date(date+'T12:00:00'),now=new Date();if(period==='all')return true;if(period==='day')return date===today();if(period==='week'){let start=new Date();start.setDate(start.getDate()-6);start.setHours(0,0,0,0);return d>=start&&d<=now;}if(period==='month')return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();return d.getFullYear()===now.getFullYear();}
function renderDeposits(){let list=state.deposits.filter(d=>periodMatch(d.date,$('depositPeriod').value)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);$('depositTable').innerHTML=list.map(d=>`<tr><td>${dateLabel(d.date)}</td><td>${esc(d.note||'—')}</td><td class="amount-cell">+${num(d.amount)} EGP</td><td><button class="delete-deposit" data-deposit-delete="${d.id}">حذف</button></td></tr>`).join('');$('depositEmpty').classList.toggle('hidden',list.length>0);$('savingsBalance').innerHTML=`${num(totalDeposits())} <small>EGP</small>`;$('depositCount').textContent=state.deposits.length;}
function renderInsights(){let range=insightRange,dep=depositsByRange(range),tasks=state.tasks.filter(t=>inSelectedPeriod(t.date,range)),done=tasks.filter(isDone).length,pending=tasks.length-done,focus=Object.entries(state.focusByDate).filter(([d])=>inSelectedPeriod(d,range)).reduce((sum,[,v])=>sum+Number(v||0),0),pct=tasks.length?Math.round(done/tasks.length*100):0,habitCompletions=state.habits.reduce((sum,h)=>sum+h.doneDates.filter(d=>inSelectedPeriod(d,range)).length,0),days=range==='day'?1:range==='week'?7:range==='month'?30:Math.max(1,Math.ceil((new Date()-new Date(new Date().getFullYear(),0,1))/(86400000))+1),habitOpportunities=state.habits.length*days,habitPct=habitOpportunities?Math.round(habitCompletions/habitOpportunities*100):0;let titles={day:'ملخص اليوم',week:'ملخص آخر 7 أيام',month:'ملخص آخر 30 يوم',year:'ملخص السنة الحالية'},dateText={day:dateLabel(today()),week:`من ${dateLabel(localDate(periodStart('week')))} إلى ${dateLabel(today())}`,month:`من ${dateLabel(localDate(periodStart('month')))} إلى ${dateLabel(today())}`,year:`يناير – ${new Date().toLocaleDateString('ar-EG',{month:'long',year:'numeric'})}`};$('insightPeriodTitle').textContent=titles[range];$('insightPeriodDates').textContent=dateText[range];$('insightDone').textContent=done;$('insightTaskTotal').textContent=tasks.length;$('insightRate').innerHTML=`${pct}<span class="unit">%</span>`;$('insightFocus').innerHTML=`${focus}<span class="unit">د</span>`;$('insightSavings').innerHTML=`${num(totalDeposits(dep))} <span class="unit">ج.م</span>`;$('insightHabits').textContent=habitCompletions;$('insightHabitRate').innerHTML=`${habitPct}<span class="unit">%</span>`;$('insightSavingsChart').innerHTML=chartMarkup(range,true);$('savingsChartTag').textContent=range==='day'?'اليوم':range==='week'?'7 أيام':range==='month'?'30 يوم':'12 شهر';$('completionRing').style.setProperty('--progress',`${pct*3.6}deg`);$('completionPercent').textContent=pct+'%';$('legendDone').textContent=done;$('legendPending').textContent=pending;$('breakdownDeposits').textContent=egp(totalDeposits(dep));$('breakdownDepositCount').textContent=dep.length;$('breakdownPending').textContent=pending;$('breakdownHabitTypes').textContent=state.habits.length;}

function renderAll(){refreshTimers();renderTasks();renderOverview();renderDeposits();if($('view-insights').classList.contains('active'))renderInsights();}
function openModal(id){if(id==='taskModal'){ $('taskDue').value=today(); const now=new Date(); $('taskStartTime').value=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`; }$(id).showModal();}
function closeModal(id){$(id).close();}
function submitTask(e){e.preventDefault();let title=$('taskName').value.trim(),duration=Number($('taskDuration').value),date=$('taskDue').value,startTime=$('taskStartTime').value;if(!title||!Number.isFinite(duration)||duration<1||duration>1440||!date||!startTime)return toast('راجعي بيانات المهمة');state.tasks.push({id:uid(),title,duration,startTime,remaining:duration*60,category:$('taskCategory').value,date,status:'pending',runningAt:null,createdAt:Date.now()});save();closeModal('taskModal');$('taskForm').reset();renderAll();toast('تمت إضافة المهمة بنجاح');}
function handleTaskClick(e){let b=e.target.closest('[data-task-action]');if(!b)return;let row=b.closest('[data-task-id]'),t=state.tasks.find(x=>x.id===row.dataset.taskId);if(!t)return;let action=b.dataset.taskAction;if(action==='delete'){state.tasks=state.tasks.filter(x=>x.id!==t.id);toast('تم حذف المهمة');}else if(action==='done'){if(t.runningAt){t.remaining=taskRemaining(t);t.runningAt=null;}if(!isDone(t)){t.status='done';t.remaining=0;t.completedAt=Date.now();state.focusByDate[t.date]=(state.focusByDate[t.date]||0)+t.duration;toast('أحسنتِ! المهمة اكتملت 🎉');}else{t.status='pending';t.remaining=t.duration*60;t.completedAt=null;state.focusByDate[t.date]=Math.max(0,(state.focusByDate[t.date]||0)-t.duration);}}else if(action==='timer'){if(t.runningAt){t.remaining=taskRemaining(t);t.runningAt=null;t.status='pending';toast('تم إيقاف المؤقت');}else{state.tasks.forEach(x=>{if(x.runningAt){x.remaining=taskRemaining(x);x.runningAt=null;x.status='pending';}});t.runningAt=Date.now();t.status='running';toast('بدأ مؤقت المهمة');}}save();renderAll();}
function submitDeposit(e){e.preventDefault();let amount=Number($('depositAmount').value),note=$('depositNote').value.trim();if(!Number.isFinite(amount)||amount<=0)return toast('اكتبي مبلغًا صحيحًا');state.deposits.push({id:uid(),amount,note,date:today(),createdAt:Date.now()});save();$('depositForm').reset();renderAll();toast('تم تسجيل التحويل بنجاح');}
function toggleHabit(id){let h=state.habits.find(x=>x.id===id);if(!h)return;let i=h.doneDates.indexOf(today());if(i>=0)h.doneDates.splice(i,1);else h.doneDates.push(today());save();renderAll();}
function submitHabit(e){e.preventDefault();let title=$('habitName').value.trim();if(!title)return;if(state.habits.some(h=>h.title.toLowerCase()===title.toLowerCase()))return toast('العادة موجودة بالفعل');state.habits.push({id:uid(),title,doneDates:[]});save();closeModal('habitModal');$('habitForm').reset();renderAll();toast('تمت إضافة العادة');}
function focusRemaining(){let p=state.pomodoro;return p.runningAt?Math.max(0,p.remaining-Math.floor((Date.now()-p.runningAt)/1000)):p.remaining;}
function renderFocus(){let rem=focusRemaining();$('focusClock').textContent=clock(rem);let running=!!state.pomodoro.runningAt;$('focusStart').textContent=running?'إيقاف الجلسة':'ابدئي التركيز';$('focusStatus').classList.toggle('running',running);$('focusStatus').innerHTML=`<i></i> ${running?'جلسة جارية':'جاهز للبدء'}`;}
function toggleFocus(){let p=state.pomodoro;if(p.runningAt){p.remaining=focusRemaining();p.runningAt=null;toast('تم إيقاف جلسة التركيز');}else{if(p.remaining<=0)p.remaining=1500;p.runningAt=Date.now();toast('ابدئي، ركزي على خطوة واحدة ✨');}save();renderFocus();}
function resetFocus(){state.pomodoro={remaining:1500,runningAt:null};save();renderFocus();}
function tickFocus(){let p=state.pomodoro;if(p.runningAt&&focusRemaining()<=0){p.remaining=0;p.runningAt=null;save();toast('انتهت جلسة التركيز! خدي استراحة قصيرة.');}renderFocus();}
function init(){setTheme(state.theme||'dark');let now=new Date();$('topDate').textContent=now.toLocaleDateString('ar-EG',{weekday:'short',day:'numeric',month:'short'});$('heroDate').textContent=now.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});$('overviewDate').textContent=now.toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.open)));$('themeToggle').addEventListener('click',()=>setTheme(state.theme==='dark'?'light':'dark'));$('mobileMenu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('heroAddTask').addEventListener('click',()=>openModal('taskModal'));$('addTaskButton').addEventListener('click',()=>openModal('taskModal'));$('addHabitButton').addEventListener('click',()=>openModal('habitModal'));document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
$('taskForm').addEventListener('submit',submitTask);$('habitForm').addEventListener('submit',submitHabit);$('depositForm').addEventListener('submit',submitDeposit);$('overviewTaskList').addEventListener('click',handleTaskClick);$('fullTaskList').addEventListener('click',handleTaskClick);
$('taskFilters').addEventListener('click',e=>{let b=e.target.closest('[data-filter]');if(!b)return;taskFilter=b.dataset.filter;document.querySelectorAll('#taskFilters button').forEach(x=>x.classList.toggle('selected',x===b));renderTasks();});
$('habitGrid').addEventListener('click',e=>{let check=e.target.closest('[data-habit-toggle]'),del=e.target.closest('[data-habit-delete]');if(check)toggleHabit(check.dataset.habitToggle);if(del){state.habits=state.habits.filter(h=>h.id!==del.dataset.habitDelete);save();renderAll();toast('تم حذف العادة');}});
document.querySelectorAll('[data-amount]').forEach(b=>b.addEventListener('click',()=>{$('depositAmount').value=b.dataset.amount;$('depositNote').focus();}));$('depositTable').addEventListener('click',e=>{let b=e.target.closest('[data-deposit-delete]');if(!b)return;state.deposits=state.deposits.filter(d=>d.id!==b.dataset.depositDelete);save();renderAll();toast('تم حذف التحويل');});
$('depositPeriod').addEventListener('change',renderDeposits);$('overviewSavingsRange').addEventListener('change',renderOverview);document.querySelectorAll('#insightPeriods [data-period]').forEach(b=>b.addEventListener('click',()=>{insightRange=b.dataset.period;document.querySelectorAll('#insightPeriods [data-period]').forEach(x=>x.classList.toggle('selected',x===b));renderInsights();}));$('focusStart').addEventListener('click',toggleFocus);$('focusReset').addEventListener('click',resetFocus);
$('globalSearch').addEventListener('input',e=>{searchTerm=e.target.value.trim().toLowerCase();renderTasks();if(searchTerm)showView('tasks');});
$('settingsBtn').addEventListener('click',()=>toast('استخدمي زر ☼ لتبديل المظهر'));$('userChip').addEventListener('click',()=>toast('أهلًا بيكي في مساحة ندى'));
renderAll();renderFocus();setInterval(()=>{refreshTimers();renderTasks();renderOverview();tickFocus();},1000);}
document.addEventListener('DOMContentLoaded',init);
