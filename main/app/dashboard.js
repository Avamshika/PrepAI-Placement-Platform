(function () {
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')||fallback;}catch(_){return fallback;}};
  const profile=read('prepAIUser',{}), preferences=read('prepAIPreferencesV1',{});
  const enriched={...profile,branch:preferences.branch||profile.branch};
  const saved=read(PrepAIPlanner.statusKey,{}), completedTotal=Object.values(saved).filter((status)=>status==='completed').length;
  const tasks=PrepAIPlanner.buildTasks(enriched,preferences,{completedCount:completedTotal});
  const completed=tasks.filter((task)=>saved[task.id]==='completed').length;
  document.getElementById('dashboardDone').textContent=String(completed);
  document.getElementById('dashboardPending').textContent=String(tasks.length-completed);
  const host=document.getElementById('dashboardNextTask'), task=tasks.find((item)=>saved[item.id]!=='completed')||tasks[0];
  if(task){
    const title=document.createElement('h2');title.id='nextTaskTitle';title.textContent=task.title;
    const reason=document.createElement('p');reason.textContent=`Why this: ${task.reason}`;
    const meta=document.createElement('p');meta.className='dashboard-task-meta';meta.textContent=`${task.area} · ${task.minutes} minutes · ${task.priority} · ${task.reasonCode}`;
    const link=document.createElement('a');link.href=task.href;link.textContent='Open suggested activity';
    host.replaceChildren(title,reason,meta,link);
  }
  const reports=preferences.selfReports||{};
  const evidence=document.getElementById('dashboardEvidence');
  const parts=['dsa','aptitude','coreCS','interview'].map((id)=>[id,reports[id]]);
  const section=document.createElement('div');section.className='dashboard-evidence-list';
  parts.forEach(([id,value])=>{const item=document.createElement('span');item.textContent=`${PrepAIPlanner.labels[id]}: ${value ? `self-reported ${value}` : 'insufficient evidence'}`;section.append(item);});
  const note=document.createElement('p');note.textContent='Self-reports are not assessment results. Completing a task is not a mastery classification.';
  evidence.replaceChildren(section,note);
})();
