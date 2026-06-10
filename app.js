const LS_KEY = 'notas_app_v1';
const $ = id => document.getElementById(id);
const form = $('noteForm');
const desc = $('desc');
const dateInput = $('date');
const category = $('category');
const notesList = $('notesList');
const totalNotes = $('totalNotes');
const workNotes = $('workNotes');
const leisureNotes = $('leisureNotes');
const monthNotes = $('monthNotes');
const categoryFilter = $('categoryFilter');
const activeFilter = $('activeFilter');
const clearFilter = $('clearFilter');
const prevMonth = $('prevMonth');
const nextMonth = $('nextMonth');
const monthLabel = $('monthLabel');
const calendarGrid = $('calendarGrid');
let notes = [];
let categoryChart;
let currentDate = new Date();
let selectedCategory = 'Todos';
let selectedDay = null;

function init(){
  dateInput.value = new Date().toISOString().slice(0,10);
  load();
  attach();
  render();
}

function attach(){
  form.addEventListener('submit', e => { e.preventDefault(); addNote(); });
  $('clearBtn').addEventListener('click', clearForm);
  categoryFilter.addEventListener('change', e => { selectedCategory = e.target.value; selectedDay = null; render(); });
  clearFilter.addEventListener('click', () => { selectedCategory = 'Todos'; selectedDay = null; categoryFilter.value = 'Todos'; render(); });
  prevMonth.addEventListener('click', () => changeMonth(-1));
  nextMonth.addEventListener('click', () => changeMonth(1));
}

function save(){ localStorage.setItem(LS_KEY, JSON.stringify(notes)); }
function load(){ const raw = localStorage.getItem(LS_KEY); notes = raw ? JSON.parse(raw) : []; }

function addNote(){
  const text = desc.value.trim();
  const date = dateInput.value;
  const cat = category.value;
  if(!text) return alert('Añade una descripción para tu nota.');
  if(!date) return alert('Selecciona una fecha válida.');
  notes.push({ id: Date.now(), text, date, category: cat });
  save();
  clearForm();
  render();
}

function clearForm(){
  form.reset();
  dateInput.value = new Date().toISOString().slice(0,10);
}

function removeNote(id){
  notes = notes.filter(note => note.id !== id);
  save();
  render();
}

function changeMonth(offset){
  currentDate.setMonth(currentDate.getMonth() + offset);
  render();
}

function getFilteredNotes(){
  return notes
    .filter(note => selectedCategory === 'Todos' || note.category === selectedCategory)
    .filter(note => !selectedDay || note.date === selectedDay)
    .sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id);
}

function render(){
  renderStats();
  renderNotes();
  renderCalendar();
  renderCategoryChart();
}

function renderStats(){
  const total = notes.length;
  const work = notes.filter(note => note.category === 'Trabajo').length;
  const leisure = notes.filter(note => note.category === 'Ocio').length;
  const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2,'0')}`;
  const monthCount = notes.filter(note => note.date.startsWith(monthKey)).length;

  totalNotes.textContent = total;
  workNotes.textContent = work;
  leisureNotes.textContent = leisure;
  monthNotes.textContent = monthCount;
  activeFilter.textContent = selectedDay
    ? `Filtro: ${selectedCategory} • ${selectedDay}`
    : `Filtro: ${selectedCategory}`;
}

function renderNotes(){
  notesList.innerHTML = '';
  const list = getFilteredNotes();
  if(list.length === 0){
    notesList.innerHTML = '<li class="empty-state">No hay notas para este filtro. Añade una nueva nota o cambia el filtro.</li>';
    return;
  }

  list.forEach(note => {
    const li = document.createElement('li');
    li.className = 'note-item';
    li.innerHTML = `
      <div class="note-main">
        <div class="note-meta">
          <span class="note-date">${note.date}</span>
          <span class="note-category note-${note.category.toLowerCase()}">${note.category}</span>
        </div>
        <p>${note.text}</p>
      </div>
      <button class="btn small danger" data-id="${note.id}">Eliminar</button>
    `;
    li.querySelector('button').addEventListener('click', () => removeNote(Number(note.id)));
    notesList.appendChild(li);
  });
}

function renderCalendar(){
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;
  monthLabel.textContent = currentDate.toLocaleDateString('es-ES', { month:'long', year:'numeric' });

  calendarGrid.innerHTML = '';
  for(let i = 0; i < startOffset; i++){
    const cell = document.createElement('div');
    cell.className = 'day-cell empty';
    calendarGrid.appendChild(cell);
  }

  for(let day = 1; day <= days; day++){
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const dayNotes = notes.filter(note => note.date === dateStr);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'day-cell';
    if(selectedDay === dateStr) cell.classList.add('selected');
    cell.innerHTML = `
      <span class="day-number">${day}</span>
      ${dayNotes.length ? `<span class="day-pill">${dayNotes.length}</span>` : ''}
    `;
    cell.addEventListener('click', () => {
      selectedDay = selectedDay === dateStr ? null : dateStr;
      render();
    });
    // doble clic abre el formulario con la fecha prellenada para crear nota rápida
    cell.addEventListener('dblclick', (ev) => {
      ev.preventDefault();
      // prellenar formulario
      dateInput.value = dateStr;
      // quitar cualquier filtro de día para que al guardar se muestre en la lista
      selectedDay = null;
      // enfocar el textarea
      desc.focus();
      // desplazar al formulario (suave)
      const top = document.querySelector('.form-panel');
      if(top) top.scrollIntoView({behavior:'smooth', block:'start'});
    });
    calendarGrid.appendChild(cell);
  }
}

function getCategoryTotals(){
  return notes.reduce((totals, note) => {
    totals[note.category] = (totals[note.category] || 0) + 1;
    return totals;
  }, {});
}

function renderCategoryChart(){
  const totals = getCategoryTotals();
  const labels = Object.keys(totals);
  const data = labels.map(label => totals[label]);
  const colors = labels.map(label => {
    switch(label){
      case 'Trabajo': return '#60A5FA';
      case 'Ocio': return '#F59E0B';
      case 'Personal': return '#34D399';
      case 'Urgente': return '#F472B6';
      default: return '#A78BFA';
    }
  });

  const ctx = $('categoryChart').getContext('2d');
  if(categoryChart) categoryChart.destroy();
  categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets:[{ data, backgroundColor: colors }] },
    options: { plugins:{legend:{position:'bottom'}}, cutout:'65%' }
  });
}

document.addEventListener('DOMContentLoaded', init);
