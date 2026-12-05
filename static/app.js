const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
let books = [];
let activeFilter = 'Todos';
let toastTimer;

function iconRefresh() { window.lucide?.createIcons(); }
function showToast(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function coverMarkup(book) {
  const cover = book.cover_url ? `<img src="${escapeHtml(book.cover_url)}" alt="Capa de ${escapeHtml(book.title)}" loading="lazy" onerror="this.parentElement.classList.add('cover-fallback');this.remove()">` : '';
  return `${cover}<div class="cover-art cover-tone-${book.id % 4}"><span class="cover-art-mark">est.</span><strong>${escapeHtml(book.title)}</strong><small>${escapeHtml(book.author)}</small><i>ESTANTE ABERTA · ${String(book.id).padStart(2, '0')}</i></div>`;
}
function render() {
  const query = $('#local-search').value.trim().toLocaleLowerCase('pt-BR');
  const shown = books.filter(book => (activeFilter === 'Todos' || book.status === activeFilter) && `${book.title} ${book.author}`.toLocaleLowerCase('pt-BR').includes(query));
  $('#book-grid').innerHTML = shown.map(book => {
    const progress = Math.min(100, Math.max(0, book.progress || 0));
    const statusClass = book.status === 'Lendo' ? 'reading' : book.status === 'Concluído' ? 'done' : 'wishlist';
    return `<article class="book-card glass" data-id="${book.id}"><div class="cover-wrap ${book.cover_url ? '' : 'cover-fallback'}">${coverMarkup(book)}<span class="status-badge ${statusClass}">${escapeHtml(book.status)}</span><button class="delete-book" data-delete="${book.id}" aria-label="Remover ${escapeHtml(book.title)}"><i data-lucide="x"></i></button></div><div class="book-info"><h3 title="${escapeHtml(book.title)}">${escapeHtml(book.title)}</h3><p>${escapeHtml(book.author)}</p>${book.status === 'Lendo' ? `<div class="progress-meta"><span>Seu progresso</span><span>${progress}%</span></div><div class="progress-track"><span style="width:${progress}%"></span></div><button class="page-update" data-page="${book.id}"><i data-lucide="plus"></i> Atualizar páginas</button>` : book.status === 'Concluído' ? `<div class="completed-note"><i data-lucide="circle-check"></i> Leitura concluída</div>` : `<button class="start-reading" data-start="${book.id}"><i data-lucide="book-open"></i> Começar leitura</button>`}</div></article>`;
  }).join('');
  const reading = books.filter(b => b.status === 'Lendo').length;
  const done = books.filter(b => b.status === 'Concluído').length;
  $('#stat-total').textContent = books.length.toString().padStart(2, '0');
  $('#stat-reading').textContent = reading.toString().padStart(2, '0');
  $('#stat-done').textContent = done.toString().padStart(2, '0');
  $('#all-count').textContent = books.length;
  $('#nav-count').textContent = books.length;
  $('#empty-state').classList.toggle('hidden', shown.length > 0);
  $('#book-grid').classList.toggle('hidden', shown.length === 0);
  iconRefresh();
}
async function loadBooks() {
  try { const response = await fetch('/api/books'); books = await response.json(); render(); }
  catch { showToast('Não foi possível carregar sua estante.'); }
}
function setFilter(filter) {
  activeFilter = filter;
  $$('.pill').forEach(button => button.classList.toggle('active', button.dataset.filter === filter));
  $$('.filter-link').forEach(button => button.classList.toggle('selected', button.dataset.filter === filter));
  render();
}
function openDialog() { $('#search-dialog').showModal(); setTimeout(() => $('#catalog-query').focus(), 80); }
function coverForResult(book) { return book.cover_url || ''; }
let searchTimer;
async function searchCatalog(query) {
  if (!query.trim()) { $('#search-results').innerHTML = '<div class="search-hint"><i data-lucide="sparkles"></i><span>Pesquise no catálogo da Open Library e guarde uma nova leitura.</span></div>'; iconRefresh(); return; }
  $('#search-results').innerHTML = '<div class="search-hint"><span class="spinner"></span><span>Procurando histórias…</span></div>';
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Busca indisponível.');
    if (!data.length) { $('#search-results').innerHTML = '<div class="search-hint"><span>Nenhum livro encontrado. Tente outro título.</span></div>'; return; }
    $('#search-results').innerHTML = data.map((book, index) => `<article class="result-row"><div class="result-cover ${book.cover_url ? '' : 'cover-fallback'}">${coverForResult(book) ? `<img src="${escapeHtml(book.cover_url)}" alt="" onerror="this.remove()">` : ''}</div><div class="result-copy"><strong>${escapeHtml(book.title)}</strong><span>${escapeHtml(book.author)}${book.year ? ` · ${book.year}` : ''}</span></div><button class="add-result" data-result="${index}" aria-label="Adicionar ${escapeHtml(book.title)}"><i data-lucide="plus"></i></button></article>`).join('');
    $$('#search-results [data-result]').forEach(button => button.addEventListener('click', async () => {
      const book = data[Number(button.dataset.result)];
      const response = await fetch('/api/books', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({title:book.title, author:book.author, total_pages:book.total_pages, cover_url:book.cover_url})});
      if (response.ok) { showToast('Livro adicionado à sua estante.'); $('#search-dialog').close(); $('#catalog-query').value = ''; await loadBooks(); }
    }));
    iconRefresh();
  } catch (error) { $('#search-results').innerHTML = `<div class="search-hint"><span>${escapeHtml(error.message || 'Busca indisponível.')}</span></div>`; }
}

document.addEventListener('click', async event => {
  const pill = event.target.closest('.pill'); if (pill) setFilter(pill.dataset.filter);
  const sideFilter = event.target.closest('.filter-link'); if (sideFilter) setFilter(sideFilter.dataset.filter);
  if (event.target.closest('#open-search, #empty-search')) openDialog();
  if (event.target.closest('#close-search')) $('#search-dialog').close();
  if (event.target.closest('#see-all')) setFilter('Todos');
  const start = event.target.closest('[data-start]');
  if (start) {
    const book = books.find(item => item.id === Number(start.dataset.start));
    const response = await fetch(`/api/books/${book.id}`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({status:'Lendo', current_page:0})});
    if (response.ok) { await loadBooks(); showToast('Leitura iniciada. Aproveite o primeiro capítulo!'); }
  }
  const update = event.target.closest('[data-page]');
  if (update) {
    const book = books.find(item => item.id === Number(update.dataset.page));
    const raw = prompt(`Você está na página ${book.current_page} de ${book.total_pages || '?'} em “${book.title}”.\nEm qual página parou?`, String(Math.min(book.current_page + 20, book.total_pages || book.current_page + 20)));
    if (raw === null) return;
    const page = Number.parseInt(raw, 10); if (!Number.isFinite(page) || page < 0) { showToast('Digite um número de página válido.'); return; }
    await fetch(`/api/books/${book.id}`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({current_page:page})}); await loadBooks(); showToast('Progresso atualizado.');
  }
  const remove = event.target.closest('[data-delete]');
  if (remove) { await fetch(`/api/books/${remove.dataset.delete}`, {method:'DELETE'}); await loadBooks(); showToast('Livro removido da estante.'); }
});
$('#local-search').addEventListener('input', render);
$('#catalog-query').addEventListener('input', event => { clearTimeout(searchTimer); searchTimer = setTimeout(() => searchCatalog(event.target.value), 350); });
$('#search-dialog').addEventListener('click', event => { if (event.target === $('#search-dialog')) $('#search-dialog').close(); });
$('.mobile-menu').addEventListener('click', () => $('.sidebar').classList.toggle('mobile-open'));
$('#today').textContent = new Intl.DateTimeFormat('pt-BR', {day:'numeric', month:'long'}).format(new Date());
loadBooks();
iconRefresh();
