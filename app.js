/* app.js - Ритм v16.0 (Local Date Fix & Rename) */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const animate = (el, target, duration = 700) => {
  if (!el) return; const start = parseInt(el.textContent) || 0; const t0 = performance.now();
  const step = (t) => { const p = Math.min((t - t0) / duration, 1); const ease = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(start + (target - start) * ease); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};

// === 🌙 ТЕМНАЯ ТЕМА ===
const themeToggle = $('#theme-toggle');
if (themeToggle) {
  const savedTheme = localStorage.getItem('fb_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
  
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('fb_theme', next);
    themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
  });
}

// === 📥 ИМПОРТ ДАННЫХ ===
const importBtn = $('#import-btn');
const importInput = $('#import-input');
if (importBtn && importInput) {
  importBtn.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.app === "Ритм" || data.app === "FocusBoard") { // Поддержка старых бэкапов
          if (data.tasks) localStorage.setItem('fb_tasks', JSON.stringify(data.tasks));
          if (data.calendarTasks) localStorage.setItem('fb_calTasks', JSON.stringify(data.calendarTasks));
          if (data.profile) localStorage.setItem('fb_profile', JSON.stringify(data.profile));
          alert('✅ Данные успешно восстановлены! Страница будет перезагружена.');
          location.reload();
        } else {
          alert('❌ Неверный формат файла.');
        }
      } catch (err) {
        alert('❌ Ошибка чтения файла.');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; 
  });
}

// === 🕐 БЕЗОПАСНАЯ РАБОТА С ДАТАМИ (ЛОКАЛЬНОЕ ВРЕМЯ) ===
// Решает проблему со сдвигом дат на вчера из-за часовых поясов
const getLocalDateStr = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// === 🧠 АВТО-РАСПРЕДЕЛЕНИЕ (ПОЧИНЕННЫЙ АЛГОРИТМ) ===
function autoDistributeTask(task, profile, calTasks) {
  const today = new Date(); today.setHours(0,0,0,0);
  const todayStr = getLocalDateStr(today);
  
  // Безопасный парсинг дедлайна
  const deadlineParts = task.deadline.split('-');
  const deadline = new Date(deadlineParts[0], deadlineParts[1] - 1, deadlineParts[2]);
  deadline.setHours(23,59,59,999); // Конец дня дедлайна
  
  if (deadline < today) return []; // Если дедлайн в прошлом, не распределяем
  
  const diffTime = Math.abs(deadline.getTime() - today.getTime());
  const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  
  let remaining = task.totalH;
  const assignments = [];
  const maxFocus = profile.maxFocus || 4;
  const buffer = 0.5;
  const virtualLoad = new Map();
  
  // Учитываем только будущие задачи, не смотрим в прошлое
  calTasks.forEach(t => {
    if (t && t.date >= todayStr) {
      virtualLoad.set(t.date, (virtualLoad.get(t.date)||0) + t.hours);
    }
  });

  for (let i = 0; i < daysUntil && remaining > 0.05; i++) {
    const d = new Date(today); 
    d.setDate(d.getDate() + i);
    const ds = getLocalDateStr(d); // Используем безопасную локальную дату
    
    const used = virtualLoad.get(ds) || 0;
    let available = Math.max(0, maxFocus - used - buffer);
    if (available <= 0) continue;
    
    let freeDays = 0;
    for (let j = i; j < daysUntil; j++) {
      const fd = new Date(today); fd.setDate(fd.getDate()+j);
      const fdStr = getLocalDateStr(fd);
      if ((maxFocus - (virtualLoad.get(fdStr)||0) - buffer) > 0) freeDays++;
    }
    if (freeDays === 0) break;
    
    let ideal = remaining / freeDays;
    let assign = Math.min(available, Math.round(ideal * 2) / 2);
    if (Math.random() > 0.6 && assign + 0.25 <= available) assign += 0.25;
    else if (Math.random() > 0.6 && assign - 0.25 >= 0.5) assign -= 0.25;
    
    assignments.push({ id: task.id, title: task.title, date: ds, hours: assign });
    remaining -= assign;
    virtualLoad.set(ds, used + assign);
  }
  if (remaining > 0.05 && assignments.length > 0) assignments[assignments.length-1].hours += remaining;
  return assignments;
}

// === 🎊 ГЛОБАЛЬНЫЙ КОНФЕТТИ ===
function fireConfetti() { 
  const cv=document.createElement('canvas'); 
  cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9999;'; 
  cv.width=innerWidth; cv.height=innerHeight; document.body.appendChild(cv); 
  const ctx=cv.getContext('2d'), p=[]; 
  for(let i=0;i<100;i++) p.push({x:cv.width/2,y:cv.height/2,vx:(Math.random()-.5)*16,vy:(Math.random()-.5)*16-5,c:['#3b82f6','#ef4444','#10b981','#f59e0b'][Math.random()*4|0],l:90}); 
  (function loop(){ ctx.clearRect(0,0,cv.width,cv.height); let a=false; p.forEach(q=>{if(q.l>0){a=true;q.x+=q.vx;q.y+=q.vy;q.vy+=0.5;q.l--;ctx.fillStyle=q.c;ctx.fillRect(q.x,q.y,7,7);}}); a?requestAnimationFrame(loop):cv.remove(); })(); 
}

// === 1️⃣ ГЛАВНАЯ (index.html) ===
if ($('#hero-title')) {
  const title = $('#hero-title'); const txt = title.textContent; title.textContent = ''; let i = 0;
  (function type() { if (i < txt.length) { title.textContent += txt.charAt(i++); setTimeout(type, 35 + Math.random()*25); } })();
  const c = $('#hero-canvas');
  if (c) {
    const ctx = c.getContext('2d'); let w = c.width = c.offsetWidth, h = c.height = c.offsetHeight;
    const pts = Array.from({length: 40}, () => ({x:Math.random()*w, y:Math.random()*h, vx:(Math.random()-.5)*1.2, vy:(Math.random()-.5)*1.2, s:Math.random()*2.5+1, a:Math.random()*.35+.1}));
    let mx = w/2, my = h/2;
    window.addEventListener('resize', () => { w=c.width=c.offsetWidth; h=c.height=c.offsetHeight; });
    document.addEventListener('mousemove', e => { mx=e.clientX; my=e.clientY; });
    document.addEventListener('keydown', e => {
      if (e.code === 'Space') { e.preventDefault(); pts.forEach(p => { p.vx = (Math.random()-0.5)*10; p.vy = (Math.random()-0.5)*10; }); }
    });
    (function loop() {
      ctx.clearRect(0,0,w,h);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96;
        if(Math.abs(mx-p.x)<100) p.vx -= (mx-p.x)*0.002;
        if(Math.abs(my-p.y)<100) p.vy -= (my-p.y)*0.002;
        if(p.x<0||p.x>w) p.vx*=-1; if(p.y<0||p.y>h) p.vy*=-1;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.s,0,Math.PI*2); 
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.fillStyle = isDark ? `rgba(96,165,250,${p.a})` : `rgba(59,130,246,${p.a})`; 
        ctx.fill();
      });
      requestAnimationFrame(loop);
    })();
  }
}

// === 2️⃣ МЕТОД (method.html) ===
if ($('#rings-wrapper')) {
  const obs = new IntersectionObserver(e => { e.forEach(x => { if(x.isIntersecting) { animate($('#val-low'),45,1000); animate($('#val-med'),60,1000); animate($('#val-high'),85,1000); $('#ring-low').style.strokeDashoffset=314-(314*.45); $('#ring-med').style.strokeDashoffset=314-(314*.6); $('#ring-high').style.strokeDashoffset=314-(314*.85); obs.unobserve(x.target); } }); }, {threshold:.3});
  obs.observe($('#rings-wrapper'));
  $$('.card-3d').forEach(el => {
    el.addEventListener('mousemove', e => { const r=el.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5; el.style.transform=`perspective(800px) rotateY(${x*12}deg) rotateX(${-y*12}deg)`; });
    el.addEventListener('mouseleave', () => el.style.transform='perspective(800px) rotateY(0) rotateX(0)');
  });
}

// === 3️⃣ ДОСКА (board.html) ===
if ($('#board')) {
  const datePlus = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return getLocalDateStr(d); };
  let tasks = JSON.parse(localStorage.getItem('fb_tasks')) || [
    {id:'1', title:'Изучить DOM API', energy:'high', totalH:8, deadline: datePlus(14)},
    {id:'2', title:'Проверить почту', energy:'low', totalH:1, deadline: datePlus(7)}
  ];
  let calTasks = JSON.parse(localStorage.getItem('fb_calTasks')) || [];
  const profile = JSON.parse(localStorage.getItem('fb_profile')) || { maxFocus: 4 };
  const saveTasks = () => localStorage.setItem('fb_tasks', JSON.stringify(tasks));
  const saveCal = () => localStorage.setItem('fb_calTasks', JSON.stringify(calTasks));
  
  const updateCounts = () => { ['low','med','high','done'].forEach(c => { const n=tasks.filter(t=>t.col===c||(!t.col&&t.energy===c&&c!=='done')).length; const el=$(`#count-${c}`); if(!el) return; el.textContent=n; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }); };
  
  const renderBoard = (searchQuery = '') => {
    ['low','med','high','done'].forEach(c => { 
      const l=$(`#list-${c}`); if(!l) return; l.innerHTML=''; 
      tasks.forEach(t => { 
        const tr=t.col||(c!=='done'&&t.energy); 
        if(tr===c) {
          if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase())) return;
          const el=document.createElement('div'); 
          el.className=`task-card ${c==='done'?'done':''}`; 
          el.draggable=true; el.dataset.id=t.id; el.dataset.energy=t.energy; 
          el.innerHTML=`<h4>${t.title}</h4><div class="meta"><span>⏱️ ${t.totalH}ч | 📅 ${t.deadline}</span></div><button class="delete-btn">&times;</button>`; 
          l.appendChild(el); 
        } 
      }); 
    });
    updateCounts();
  };

  const searchInput = $('#task-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => renderBoard(e.target.value));
  }

  $$('.column').forEach(col => { col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drag-over'); }); col.addEventListener('dragleave', () => col.classList.remove('drag-over')); col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('drag-over'); const id=e.dataTransfer.getData('text/plain'); const t=tasks.find(x=>x.id===id); if(t){t.col=col.dataset.col; if(col.dataset.col==='done') { calTasks = calTasks.filter(ct => ct.id !== id); saveCal(); fireConfetti(); } saveTasks(); renderBoard(searchInput?.value);} }); });
  document.addEventListener('dragstart', e => { if(e.target.classList.contains('task-card')){e.dataTransfer.setData('text/plain',e.target.dataset.id); e.target.classList.add('dragging');} });
  document.addEventListener('dragend', e => e.target.classList.remove('dragging'));
  document.addEventListener('click', e => { if(e.target.classList.contains('delete-btn')){tasks=tasks.filter(t=>t.id!==e.target.parentElement.dataset.id); saveTasks(); renderBoard(searchInput?.value);} });
  
  const modal = $('#add-task-modal'), openBtn = $('#open-task-btn');
  if(openBtn && modal) {
    openBtn.addEventListener('click', () => modal.classList.add('open'));
    $('.modal-close').addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', e => { if(e.target===modal) modal.classList.remove('open'); });
    $('#manual-task-form').addEventListener('submit', e => {
      e.preventDefault();
      const newTask = {id:Date.now().toString(), title:$('#m-title').value, energy:$('#m-energy').value, totalH:parseInt($('#m-hours').value), deadline:$('#m-deadline').value, col:$('#m-energy').value};
      tasks.push(newTask);
      const assignments = autoDistributeTask(newTask, profile, calTasks);
      calTasks.push(...assignments);
      saveTasks(); saveCal(); renderBoard(searchInput?.value); fireConfetti();
      modal.classList.remove('open'); $('#manual-task-form').reset();
      alert(`✅ Задача создана и распределена на ${assignments.length} дней.`);
    });
  }
  document.addEventListener('keydown', e => { if(document.activeElement.tagName==='INPUT'||document.activeElement.tagName==='SELECT') return; if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const cols=$$('.column'); let cur=[...cols].findIndex(c=>c===document.activeElement); let next=e.key==='ArrowRight'?(cur+1)%cols.length:(cur-1+cols.length)%cols.length; if(cur===-1) cols[0].focus(); else cols[next].focus();} if(e.key==='Escape') modal?.classList.remove('open'); });
  
  renderBoard();

  const isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window;
  if (isMobile) {
    let selectedTask = null;
    document.addEventListener('click', e => {
      const task = e.target.closest('.task-card');
      const col = e.target.closest('.column');
      if (task && !col) {
        e.stopPropagation();
        document.querySelectorAll('.task-card').forEach(c => c.classList.remove('mobile-selected'));
        task.classList.add('mobile-selected');
        selectedTask = task;
      } else if (col && selectedTask) {
        const taskId = selectedTask.dataset.id;
        const targetCol = col.dataset.col;
        const t = tasks.find(x => x.id === taskId);
        if (t) {
          t.col = targetCol;
          if (targetCol === 'done') {
            calTasks = calTasks.filter(ct => ct.id !== taskId);
            saveCal();
            fireConfetti();
          }
          saveTasks();
          selectedTask.classList.remove('mobile-selected');
          selectedTask = null;
          renderBoard(searchInput?.value);
        }
      } else if (!task && !col) {
        document.querySelectorAll('.task-card').forEach(c => c.classList.remove('mobile-selected'));
        selectedTask = null;
      }
    });
  }
}

// === 4️⃣ КАЛЕНДАРЬ (calendar.html) ===
if ($('#calendar-grid')) {
  const defaultProfile = { sleep:'23:00', wake:'07:00', workS:'09:00', workE:'15:00', meal1:'08:00', meal2:'13:00', meal3:'19:00', breakEvery:90, maxFocus:4 };
  let rawProfile = JSON.parse(localStorage.getItem('fb_profile') || 'null');
  let profile = rawProfile ? { ...defaultProfile, ...rawProfile } : { ...defaultProfile };

  let rawCalTasks = JSON.parse(localStorage.getItem('fb_calTasks') || 'null');
  let calTasks = Array.isArray(rawCalTasks) ? rawCalTasks : [];

  const todayStr = getLocalDateStr(new Date());
  let currentMonth = new Date();
  let currentTimeline = [];
  let selDate = null;
  let timelineCounter = 0;
  const area = $('#calendar-area');

  // Лимиты навигации (Текущий месяц и 6 вперед)
  const minMonthLimit = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const maxMonthLimit = new Date(new Date().getFullYear(), new Date().getMonth() + 6, 1);

  const timeToM = t => {
    if (!t || typeof t !== 'string' || !t.includes(':')) return 0;
    return t.split(':').reduce((a,b)=>a*60+Number(b), 0);
  };
  
  const mToTime = m => `${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  const save = () => localStorage.setItem('fb_calTasks', JSON.stringify(calTasks));
  const saveProf = () => localStorage.setItem('fb_profile', JSON.stringify(profile));

  // === 📅 ЛОГИКА НАВИГАЦИИ И ВЫБОРА МЕСЯЦА ===
  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const monthTitle = $('#current-month-title');
  const prevBtn = $('#prev-month-btn');
  const nextBtn = $('#next-month-btn');
  const monthPicker = $('#month-picker');
  const pickerGrid = $('#picker-grid');
  const pickerYear = $('#picker-year');

  const updateMonthTitle = () => {
    if(monthTitle) monthTitle.textContent = `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;
    // Блокируем кнопки, если уперлись в лимит
    if(prevBtn) prevBtn.disabled = currentMonth.getTime() <= minMonthLimit.getTime();
    if(nextBtn) nextBtn.disabled = currentMonth.getTime() >= maxMonthLimit.getTime();
  };

  if(prevBtn) prevBtn.addEventListener('click', () => {
    const prev = new Date(currentMonth); prev.setMonth(prev.getMonth()-1);
    if(prev >= minMonthLimit) { currentMonth = prev; renderCalendar(); updateMonthTitle(); }
  });
  if(nextBtn) nextBtn.addEventListener('click', () => {
    const next = new Date(currentMonth); next.setMonth(next.getMonth()+1);
    if(next <= maxMonthLimit) { currentMonth = next; renderCalendar(); updateMonthTitle(); }
  });

  if(monthTitle && monthPicker) {
    monthTitle.addEventListener('click', () => { renderMonthPicker(); monthPicker.classList.add('open'); });
    monthPicker.addEventListener('click', e => { if(e.target === monthPicker) monthPicker.classList.remove('open'); });
  }

  function renderMonthPicker() {
    if(!pickerGrid || !pickerYear) return;
    const year = currentMonth.getFullYear();
    pickerYear.textContent = year;
    pickerGrid.innerHTML = '';

    monthNames.forEach((name, i) => {
      const btn = document.createElement('div');
      btn.className = 'picker-month';
      btn.textContent = name;
      
      const iterMonth = new Date(year, i, 1);
      if (iterMonth < minMonthLimit || iterMonth > maxMonthLimit) {
        btn.classList.add('disabled');
      } else {
        if (i === currentMonth.getMonth() && year === currentMonth.getFullYear()) btn.classList.add('current');
        btn.addEventListener('click', () => {
          currentMonth = new Date(year, i, 1);
          renderCalendar(); updateMonthTitle();
          monthPicker.classList.remove('open');
        });
      }
      pickerGrid.appendChild(btn);
    });
  }

  // === ОСНОВНАЯ ЛОГИКА ТАЙМЛАЙНА ===
  function generateTimeline(dateStr) {
    const start = timeToM(profile.wake); const end = timeToM(profile.sleep);
    if (!start || !end || start >= end) return [];
    const schedule = []; let cursor = start;
    const add = (type, title, dur, locked=false) => { const s=cursor, e=s+dur*60; schedule.push({id:timelineCounter++, type, title, start:s, end:e, duration:dur, locked}); cursor=e; return cursor; };
    if (timeToM(profile.meal1) > start) cursor = timeToM(profile.meal1); add('meal', '🍳 Завтрак', 0.5, true); cursor = timeToM(profile.meal1)+30;
    if (timeToM(profile.workS) > cursor) cursor = timeToM(profile.workS); add('blocked', '🏢 Учёба/Работа', (timeToM(profile.workE)-timeToM(profile.workS))/60, true); cursor = timeToM(profile.workE);
    if (cursor < timeToM(profile.meal2)) add('meal', '🍽️ Обед', 1, true); cursor = Math.max(cursor, timeToM(profile.meal2)+60);
    if (cursor < timeToM(profile.meal3)) add('meal', '🍲 Ужин', 1, true); cursor = Math.max(cursor, timeToM(profile.meal3)+60);
    const dayTasks = calTasks.filter(t => t && t.date === dateStr && t.hours > 0);
    let focusAcc = 0;
    for (let task of dayTasks) { let h = task.hours; while(h > 0 && cursor < end) { let step = Math.min(h, 2); if (focusAcc >= profile.breakEvery/60) { add('break', '☕ Перерыв', 0.25, true); focusAcc=0; } add('work', task.title, step); h -= step; focusAcc += step; } }
    add('sleep', '😴 Сон', (1440-end)/60, true);
    return schedule.filter(b => b.duration > 0 && b.end <= 1440);
  }

  const renderCalendar = () => {
    const grid = $('#calendar-grid'); if (!grid) return; grid.innerHTML = '';
    const y = currentMonth.getFullYear(), m = currentMonth.getMonth(), dInM = new Date(y, m+1, 0).getDate();
    for(let d=1; d<=dInM; d++) {
      const ds = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const dayT = calTasks.filter(t=>t && t.date===ds); const total = dayT.reduce((s,t)=>s+(t.hours||0),0);
      const cell = document.createElement('div'); cell.className = `day-cell ${ds===todayStr?'today':''}`;
      cell.innerHTML = `<div class="day-num">${d}</div>${dayT.slice(0,2).map(t=>`<div class="task-chip ${t.hours>2?'chip-high':t.hours>1?'chip-med':'chip-low'}">${t.title || 'Блок'} (${t.hours||0}ч)</div>`).join('')}${dayT.length>2?`<div style="font-size:0.65rem;color:var(--text-muted)">+${dayT.length-2}</div>`:''}<div class="day-load">️ ${total.toFixed(1)}ч</div>`;
      cell.dataset.date = ds; grid.appendChild(cell);
    }
  };

  renderCalendar();
  updateMonthTitle();

  $('#calendar-grid').addEventListener('click', e => {
    const cell = e.target.closest('.day-cell'); if(!cell) return;
    selDate = cell.dataset.date; timelineCounter = 0;
    currentTimeline = generateTimeline(selDate); renderTimeline();
    const panelTitle = $('#panel-day-title');
    if (panelTitle) panelTitle.textContent = ` ${new Date(selDate+'T00:00:00').toLocaleDateString('ru-RU')}`;
    if (area) area.classList.add('panel-open');
  });

  const panelCloseBtn = $('#panel-close-btn');
  if (panelCloseBtn && area) panelCloseBtn.addEventListener('click', () => area.classList.remove('panel-open'));

  function renderTimeline() {
    const tl = $('#day-timeline'); if (!tl) return; tl.innerHTML = '';
    currentTimeline.forEach(b => {
      const div = document.createElement('div');
      div.className = `timeline-block t-${b.type}`; div.dataset.id = b.id;
      div.innerHTML = `
        <div class="block-time">${mToTime(b.start)}-${mToTime(b.end)}</div>
        <div class="block-info">
          <div class="block-title">${b.title}</div>
          <div class="block-meta">${b.duration.toFixed(1)} ч${b.locked ? ' (авто)' : ''}</div>
          <div class="edit-controls">
            <input class="edit-input short" type="number" step="0.25" min="0" value="${b.duration}" data-field="duration" ${b.locked?'disabled':''}>
            <input class="edit-input title" type="text" value="${b.title}" data-field="title" ${b.locked?'disabled':''}>
            <button class="btn-xs lock ${b.locked?'':'unlocked'}" data-action="lock">${b.locked?'🔓':'🔒'}</button>
            <button class="btn-xs del" data-action="del">🗑️</button>
          </div>
        </div>`;
      tl.appendChild(div);
    });
    updateSummary();
  }

  function updateSummary() {
    const el = $('#day-summary'); if (!el) return;
    const sum = currentTimeline.reduce((s,b)=>s+b.duration,0);
    el.textContent = `Итого: ${sum.toFixed(1)}ч / 24ч | Свободно: ${Math.max(0, 24-sum).toFixed(1)}ч`;
    el.className = `day-summary ${sum > 24 ? 'warn' : ''}`;
  }

  const dayTimeline = $('#day-timeline');
  if (dayTimeline) {
    dayTimeline.addEventListener('input', e => {
      if(e.target.matches('.edit-input')) {
        const id = parseInt(e.target.closest('.timeline-block').dataset.id);
        const block = currentTimeline.find(b=>b.id===id); if(!block) return;
        if(e.target.dataset.field==='duration') block.duration = parseFloat(e.target.value)||0;
        if(e.target.dataset.field==='title') block.title = e.target.value;
        updateSummary();
      }
    });
    dayTimeline.addEventListener('click', e => {
      const btn = e.target.closest('.btn-xs'); if(!btn) return;
      const id = parseInt(btn.closest('.timeline-block').dataset.id);
      const block = currentTimeline.find(b=>b.id===id); if(!block) return;
      if(btn.dataset.action==='lock') { block.locked=!block.locked; btn.textContent=block.locked?'':'🔓'; btn.classList.toggle('unlocked',!block.locked); e.target.closest('.edit-controls').querySelectorAll('input').forEach(inp=>inp.toggleAttribute('disabled',block.locked)); }
      if(btn.dataset.action==='del') { currentTimeline=currentTimeline.filter(b=>b.id!==id); renderTimeline(); }
    });
  }

  const addBlockBtn = $('#add-block-btn');
  if(addBlockBtn) addBlockBtn.addEventListener('click', () => {
    const type=$('#new-type').value, title=$('#new-title').value.trim()||'Новый блок', hours=parseFloat($('#new-hours').value)||1;
    const last=currentTimeline[currentTimeline.length-1]||{end:timeToM(profile.wake)*60};
    currentTimeline.push({id:timelineCounter++,type,title,start:last.end/60*60,end:last.end/60*60+hours*60,duration:hours,locked:false}); renderTimeline();
  });

  const saveDayBtn=$('#save-day-btn');
  if(saveDayBtn) saveDayBtn.addEventListener('click', () => {
    calTasks=calTasks.filter(t=>t.date!==selDate);
    currentTimeline.filter(b=>b.type==='work').forEach(b=>calTasks.push({id:`manual-${selDate}-${b.title}`,title:b.title,date:selDate,hours:b.duration}));
    save(); renderCalendar(); if(area) area.classList.remove('panel-open');
  });

  const resetDayBtn=$('#reset-day-btn');
  if(resetDayBtn) resetDayBtn.addEventListener('click', () => { timelineCounter=0; currentTimeline=generateTimeline(selDate); renderTimeline(); });

  const openProfileBtn=$('#open-profile-btn'), profileModal=$('#profile-modal');
  if(openProfileBtn&&profileModal) openProfileBtn.addEventListener('click', () => {
    const setVal=(id,val)=>{const el=$(`#${id}`);if(el)el.value=val;};
    setVal('prof-sleep',profile.sleep);setVal('prof-wake',profile.wake);setVal('prof-work-s',profile.workS);setVal('prof-work-e',profile.workE);
    setVal('prof-meal1',profile.meal1);setVal('prof-meal2',profile.meal2);setVal('prof-meal3',profile.meal3);setVal('prof-break',profile.breakEvery);setVal('prof-max-focus',profile.maxFocus);
    profileModal.classList.add('open');
  });

  const profileForm=$('#profile-form');
  if(profileForm) profileForm.addEventListener('submit', e => {
    e.preventDefault(); const getVal=(id,fb)=>{const el=$(`#${id}`);return el?el.value:fb;};
    profile.sleep=getVal('prof-sleep',profile.sleep);profile.wake=getVal('prof-wake',profile.wake);profile.workS=getVal('prof-work-s',profile.workS);profile.workE=getVal('prof-work-e',profile.workE);
    profile.meal1=getVal('prof-meal1',profile.meal1);profile.meal2=getVal('prof-meal2',profile.meal2);profile.meal3=getVal('prof-meal3',profile.meal3);profile.breakEvery=parseInt(getVal('prof-break',profile.breakEvery));profile.maxFocus=parseInt(getVal('prof-max-focus',profile.maxFocus));
    saveProf(); if(profileModal)profileModal.classList.remove('open'); renderCalendar();
  });

  const moveTodayBtn=$('#move-today-btn');
  if(moveTodayBtn) moveTodayBtn.addEventListener('click', () => {
    const tomorrow=new Date(); tomorrow.setDate(tomorrow.getDate()+1);
    const ts=getLocalDateStr(tomorrow); calTasks.forEach(t=>{if(t&&t.date===todayStr)t.date=ts;}); save(); renderCalendar(); alert('✅ Перенесено на завтра.');
  });

  window.addEventListener('storage', e => { if(e.key==='fb_calTasks'){calTasks=JSON.parse(e.newValue)||[];renderCalendar();} });
  
  document.addEventListener('keydown', e => {
    if(!$('#calendar-grid')) return;
    if(e.key==='ArrowRight'&&nextBtn&&!nextBtn.disabled) { nextBtn.click(); }
    if(e.key==='ArrowLeft'&&prevBtn&&!prevBtn.disabled) { prevBtn.click(); }
    if(e.key==='Escape') { if(area)area.classList.remove('panel-open'); if(profileModal)profileModal.classList.remove('open'); if(monthPicker)monthPicker.classList.remove('open'); }
    if(e.key==='Enter'&&area&&area.classList.contains('panel-open')) { if(saveDayBtn)saveDayBtn.click(); }
  });
  
  $$('.modal-close').forEach(b=>b.addEventListener('click',e=>{const o=e.target.closest('.modal-overlay');if(o)o.classList.remove('open');}));

  // Мобильные свайпы
  const isMobile=window.matchMedia('(max-width:768px)').matches||'ontouchstart' in window;
  if(isMobile){
    let startX=0;const grid=$('#calendar-grid');
    if(grid){grid.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;},{passive:true});grid.addEventListener('touchend',e=>{const diff=e.changedTouches[0].clientX-startX;if(Math.abs(diff)>50){if(diff>0&&prevBtn&&!prevBtn.disabled)prevBtn.click();else if(diff<0&&nextBtn&&!nextBtn.disabled)nextBtn.click();}},{passive:true});}
  }
}

/* === 💾 ЭКСПОРТ РЕЗЕРВНОЙ КОПИИ === */
const exportBtn = $('#export-btn');
if (exportBtn) {
  exportBtn.addEventListener('click', () => {
    const backup = {
      app: "Ритм", version: "2.0", exportDate: new Date().toISOString(),
      tasks: JSON.parse(localStorage.getItem('fb_tasks')) || [],
      calendarTasks: JSON.parse(localStorage.getItem('fb_calTasks')) || [],
      profile: JSON.parse(localStorage.getItem('fb_profile')) || {}
    };
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `ritm_backup_${getLocalDateStr(new Date())}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    exportBtn.textContent = '✅ Сохранено!'; exportBtn.style.background = 'var(--success)';
    setTimeout(() => { exportBtn.textContent = '💾 Экспорт'; exportBtn.style.background = ''; }, 2000);
  });
}

if (window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window) {
  $$('.card-3d').forEach(el => el.style.transform = 'none');
}