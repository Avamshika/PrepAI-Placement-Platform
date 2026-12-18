(function () {
  const KEY = 'prepAIProjectMilestonesV1';
  const $ = (id) => document.getElementById(id);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (_) { return fallback; } };
  const profile = read('prepAIUser', {});
  const preferences = read('prepAIPreferencesV1', {});
  let catalog = [];
  function yearFromProfile() { const n=Number(preferences.academicYear || (profile.semester ? Math.ceil(Number(profile.semester)/2) : 0)); return n ? Math.min(4,Math.max(1,n)) : null; }
  function state() { return read(KEY, {}); }
  function esc(text) { const el=document.createElement('span'); el.textContent=String(text ?? ''); return el.innerHTML; }
  function makeList(title, items) { return `<h4>${title}</h4><ul>${items.map((item)=>`<li>${esc(item)}</li>`).join('')}</ul>`; }
  function render() {
    const branch = $('projectBranch').value || preferences.branch || PrepAIPlanner.normalizeBranch(profile.branch);
    const year = Number($('projectYear').value) || yearFromProfile();
    const currentPreferences = { ...preferences, branch, academicYear: year };
    const ordered = PrepAIPlanner.rankProjects(catalog, profile, currentPreferences);
    $('projectContext').textContent = `${branch || 'Choose a branch'} · ${year ? `Year ${year}` : 'Choose an academic year'}${currentPreferences.targetRole ? ` · ${currentPreferences.targetRole}` : ''}. ${branch && ordered.length && !ordered.some((entry)=>entry.project.branches.includes(branch)) ? 'Showing a foundation-stage cross-branch idea because this pilot catalog has no branch-specific project at or before the selected stage.' : ''}`;
    $('projectCount').textContent = `${ordered.length} idea${ordered.length===1?'':'s'} in this pilot catalog`;
    const saved=state(), list=$('projectList'); list.replaceChildren();
    if (!branch || !year) { $('projectCount').textContent=''; list.innerHTML='<p class="project-empty">Choose your engineering branch and academic year to see a matched project idea. ZEVANTA will not show the whole catalog as a generic recommendation.</p>'; return; }
    if (!ordered.length) { list.innerHTML='<p class="project-empty">The pilot catalog has no reviewed project idea for this branch and academic stage yet. Try the cross-branch ideas or update your profile.</p>'; return; }
    ordered.forEach(({project,reasons})=>{
      const article=document.createElement('article'); article.className='project-card';
      const reason=document.createElement('p'); reason.className='project-match'; reason.textContent=`Why suggested: ${reasons.length ? reasons.join('; ') : 'an available starting idea; add your branch, year and goal for a closer match.'}`;
      const title=document.createElement('h3'); title.textContent=project.title;
      const description=document.createElement('p'); description.textContent=project.description;
      const tags=document.createElement('div'); tags.className='project-tags'; [project.stage,project.difficulty,`${project.hours} estimated hours`,project.branches.join(', ')].forEach((v)=>{const s=document.createElement('span');s.className='project-tag';s.textContent=v;tags.append(s);});
      const details=document.createElement('details'); const summary=document.createElement('summary'); summary.textContent='Project brief and milestones'; details.append(summary);
      details.insertAdjacentHTML('beforeend',makeList('Technologies',project.technologies)+makeList('Skills to practice',project.skills)+makeList('Prerequisites',project.prerequisites)+`<h4>Step-by-step milestones</h4>`);
      const finished=project.milestones.filter((_,index)=>saved[`${project.id}:${index}`]==='completed').length;
      const progressText=document.createElement('p'); progressText.textContent=`${finished} of ${project.milestones.length} milestones completed · completion is not a skill assessment.`;
      const progress=document.createElement('progress'); progress.max=project.milestones.length; progress.value=finished; progress.setAttribute('aria-label',`${finished} of ${project.milestones.length} milestones completed`); details.append(progressText,progress);
      const milestoneList=document.createElement('ol'); milestoneList.className='milestone-list';
      project.milestones.forEach((milestone,index)=>{
        const id=`${project.id}:${index}`, priorDone=index===0 || saved[`${project.id}:${index-1}`]==='completed';
        const label=document.createElement('label'), checkbox=document.createElement('input'); checkbox.type='checkbox'; checkbox.checked=saved[id]==='completed'; checkbox.disabled=!priorDone; checkbox.setAttribute('aria-label',`Complete milestone ${index+1}: ${milestone}`);
        checkbox.addEventListener('change',()=>{const next=state();next[id]=checkbox.checked?'completed':'todo';localStorage.setItem(KEY,JSON.stringify(next));render();});
        const text=document.createElement('span');text.textContent=milestone;label.append(checkbox,text);
        const status=document.createElement('select'); status.setAttribute('aria-label',`Status for milestone ${index+1}: ${milestone}`); status.disabled=!priorDone;
        [['todo','To do'],['in-progress','In progress'],['completed','Completed'],['skipped','Skipped'],['revision-due','Revision due']].forEach(([value,name])=>{const option=document.createElement('option');option.value=value;option.textContent=name;status.append(option);}); status.value=saved[id]||'todo';
        status.addEventListener('change',()=>{const next=state();next[id]=status.value;localStorage.setItem(KEY,JSON.stringify(next));render();});
        const li=document.createElement('li');li.append(label,status);milestoneList.append(li);
      }); details.append(milestoneList);
      details.insertAdjacentHTML('beforeend',makeList('Expected deliverables',project.deliverables)+makeList('Possible extensions',project.extensions)+`<h4>GitHub portfolio guidance</h4><p>${esc(project.github)}</p><h4>Further reading</h4><ul>${project.sources.map((source)=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a></li>`).join('')}</ul><p class="project-disclaimer">Project milestones are planning checkboxes only. ZEVANTA does not claim this project has been built or assessed.</p>`);
      article.append(title,tags,description,reason,details);list.append(article);
    });
  }
  $('projectBranch').value=preferences.branch || PrepAIPlanner.normalizeBranch(profile.branch);
  $('projectYear').value=String(yearFromProfile() || '');
  function saveFilters(){preferences={...preferences,branch:$('projectBranch').value||null,academicYear:Number($('projectYear').value)||null,updatedAt:new Date().toISOString()};localStorage.setItem('prepAIPreferencesV1',JSON.stringify(preferences));render();}
  $('projectBranch').addEventListener('change',saveFilters);$('projectYear').addEventListener('change',saveFilters);
  fetch('projects.json').then((response)=>{if(!response.ok)throw new Error('Project catalog could not be loaded.');return response.json();}).then((data)=>{catalog=data;render();}).catch(()=>{$('projectList').innerHTML='<p class="project-empty">The project catalog could not be loaded. Please refresh when served through the ZEVANTA site.</p>';});
})();
