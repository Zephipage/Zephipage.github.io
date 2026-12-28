(() => {
  'use strict';
  const papers = window.PUBLICATIONS || [];
  let language = 'en';
  let papersExpanded = false;
  const initialPaperCount = 4;
  let toastTimer;
  const $ = (selector) => document.querySelector(selector);
  const text = (en, zh) => language === 'zh' ? zh : en;
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeLink = (href) => /^https:\/\//.test(href) ? escape(href) : '#';
  const external = (href, label) => `<a href="${safeLink(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  function displayVenue(p) {
    if (p.accepted) return escape(p.venue) + text(' · Accepted', ' · 已录用');
    if (p.underReviewAt) {
      const journal = escape(p.underReviewAt);
      return text(`Under review at ${journal}`, `${journal} 在投`) + ' · arXiv ' + escape(p.arxiv.version);
    }
    if (p.venue !== 'Preprint' && p.venue !== 'Withdrawn') return escape(p.venue);
    const state = p.venue === 'Withdrawn' ? text('Withdrawn', '已撤回') : 'arXiv';
    return `${state} · ${escape(p.arxiv.version)} · ${escape(p.arxiv.updated)}`;
  }
  function publicationLinks(p) {
    const label = p.venue === 'Withdrawn' ? text('Record ↗', '撤回记录 ↗') : text('Paper ↗', '论文 ↗');
    const links = [external(p.paper, label)];
    if (p.arxiv && p.paper.startsWith('https://doi.org/')) {
      links.push(external('https://arxiv.org/abs/' + p.arxiv.id, 'arXiv ↗'));
    }
    if (p.project) links.push(external(p.project, text('Project ↗', '项目主页 ↗')));
    return links.join('');
  }
  const citation = (p) => `${p.authors} (${p.year}). ${p.title}. ${p.citationVenue || p.venue}. ${p.paper}`;
  const projectNames = {physomni: 'PhysOmni', tourphysics: 'TourPhysics', uniworld: 'UniWorld', 'cocode-world': 'CoCode-World'};
  function updateWorkControls() {
    const track = $('#selected-work');
    const controls = $('#work-scroll-controls');
    const previous = $('#work-scroll-prev');
    const next = $('#work-scroll-next');
    const canScroll = track.scrollWidth > track.clientWidth + 1;
    controls.hidden = !canScroll;
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    track.setAttribute('aria-label', text('Selected work', '代表工作'));
    previous.setAttribute('aria-label', text('Previous featured work', '上一项代表工作'));
    next.setAttribute('aria-label', text('Next featured work', '下一项代表工作'));
  }
  function scrollSelectedWork(direction) {
    const track = $('#selected-work');
    const card = track.querySelector('.work-card');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const distance = card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    track.scrollBy({left: direction * distance, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  function renderSelected() {
    const track = $('#selected-work');
    const scrollLeft = track.scrollLeft;
    track.innerHTML = papers.filter(p => p.selected).map((p, i) => `<article class="work-card">
      <a class="work-image${p.architecture ? ' architecture' : ''}" href="${p.architecture ? 'assets/' + encodeURIComponent(p.architecture) : safeLink(p.project || p.paper)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(projectNames[p.id])}: ${p.architecture ? text('Open full-size architecture diagram', '查看高清架构图') : text('View project', '查看研究')}"><img src="assets/${encodeURIComponent(p.architecture || p.id + '.jpg')}" alt="${escape(projectNames[p.id])} ${p.architecture ? text('architecture, Figure 2', '架构图，图 2') : text('research overview', '研究概览')}" loading="lazy" width="680" height="380"><span class="image-arrow" aria-hidden="true">↗</span></a>
      <div class="work-meta"><span>${displayVenue(p)}</span><span>0${i + 1}</span></div>
      <h3>${external(p.project || p.paper, projectNames[p.id])}</h3>
      <p>${escape(language === 'zh' ? p.summaryZh : p.summaryEn)}</p>
      <div class="work-links">${publicationLinks(p)}</div></article>`).join('');
    track.scrollLeft = scrollLeft;
    track.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
      const fallback = document.createElement('span'); fallback.className = 'visual-fallback'; fallback.textContent = img.alt.replace(/ research overview| 研究概览/, ''); img.replaceWith(fallback);
    }, {once:true}));
    updateWorkControls();
  }
  $('#selected-work').addEventListener('scroll', updateWorkControls, {passive:true});
  window.addEventListener('resize', updateWorkControls);
  $('#work-scroll-prev').addEventListener('click', () => scrollSelectedWork(-1));
  $('#work-scroll-next').addEventListener('click', () => scrollSelectedWork(1));
  function renderPublications() {
    let lastYear = null;
    const visiblePapers = papersExpanded ? papers : papers.slice(0, initialPaperCount);
    $('#publication-list').innerHTML = visiblePapers.map(p => {
      const year = p.year !== lastYear ? p.year : ''; lastYear = p.year;
      const authors = p.authors.split(', ').map(name => name === 'Xin Zhang'
        ? '<strong>Xin Zhang</strong>' : `<span>${escape(name)}</span>`).join(', ');
      return `<article class="publication" id="paper-${p.id}"><div class="publication-year">${year}</div><div>
        <h3>${p.selected ? '<span class="selected-mark" aria-label="Selected work"></span>' : ''}${external(p.paper, escape(p.title))}</h3>
        <p class="authors">${authors}</p><div class="publication-bottom"><span class="venue">${displayVenue(p)}</span>${publicationLinks(p)}<button class="cite-button" type="button" data-cite="${p.id}" aria-expanded="false" aria-controls="citation-${p.id}">${text('Cite +', '引用 +')}</button></div>
        <div class="citation-panel" id="citation-${p.id}" hidden><p>${escape(citation(p))}</p><button type="button" class="copy-citation" data-copy="${p.id}">${text('Copy citation', '复制引用')}</button></div>
      </div></article>`;
    }).join('');
    const toggle = $('#papers-toggle');
    toggle.hidden = papers.length <= initialPaperCount;
    toggle.setAttribute('aria-expanded', String(papersExpanded));
    toggle.textContent = papersExpanded
      ? text('Show less ↑', '收起 ↑')
      : text('Show more ↓', '展开更多 ↓');
  }
  function updateControls() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $('#theme-toggle').setAttribute('aria-label', dark ? text('Switch to light theme','切换浅色主题') : text('Switch to dark theme','切换深色主题'));
    $('#language-toggle').textContent = text('中文','EN');
    $('#language-toggle').setAttribute('aria-label', text('切换为中文','Switch to English'));
    const open = $('#menu-toggle').getAttribute('aria-expanded') === 'true';
    $('#menu-toggle').setAttribute('aria-label', open ? text('Close navigation','收起导航') : text('Open navigation','展开导航'));
    const original = $('#portrait-reveal').getAttribute('aria-pressed') === 'true';
    $('#portrait-reveal').setAttribute('aria-label', original ? text('Show illustrated portrait','显示手绘肖像') : text('Show original portrait','显示原始照片'));
  }
  function setLanguage(value) {
    language = value;
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-en][data-zh]').forEach(el => el.innerHTML = el.dataset[language]);
    updateControls(); renderSelected(); renderPublications();
    try { localStorage.setItem('xin-language', language); } catch (_) {}
  }
  function toast(message) {
    $('#toast').textContent = message; $('#toast').classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2600);
  }
  $('#language-toggle').addEventListener('click', () => setLanguage(language === 'en' ? 'zh' : 'en'));
  $('#theme-toggle').addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#101715' : '#f7f7f2';
    try { localStorage.setItem('xin-theme', theme); } catch (_) {}
    updateControls();
  });
  const closeMenu = () => { $('#navigation').classList.remove('is-open'); $('#menu-toggle').setAttribute('aria-expanded','false'); updateControls(); };
  $('#menu-toggle').addEventListener('click', () => { const open = $('#navigation').classList.toggle('is-open'); $('#menu-toggle').setAttribute('aria-expanded',String(open)); updateControls(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closeMenu(); });
  document.querySelectorAll('nav a').forEach(a => a.addEventListener('click', closeMenu));
  $('#papers-toggle').addEventListener('click', () => {
    papersExpanded = !papersExpanded;
    renderPublications();
    if (!papersExpanded) $('#publications').scrollIntoView({behavior: 'instant', block: 'start'});
  });
  // The two portraits share one frame; only the original under the lens is revealed.
  const portrait = $('#portrait-reveal');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointerInside = false;
  let fullPortrait = false;
  let revealFrame = 0;
  let lens = {x: 0, y: 0, radius: 0};
  let targetLens = {x: 0, y: 0, radius: 0};
  function paintLens() {
    portrait.style.setProperty('--reveal-x', `${lens.x}px`);
    portrait.style.setProperty('--reveal-y', `${lens.y}px`);
    portrait.style.setProperty('--reveal-radius', `${lens.radius}px`);
  }
  function animateLens() {
    revealFrame = 0;
    let moving = false;
    for (const key of ['x', 'y', 'radius']) {
      const delta = targetLens[key] - lens[key];
      if (motionPreference.matches || Math.abs(delta) < .2) lens[key] = targetLens[key];
      else { lens[key] += delta * .28; moving = true; }
    }
    paintLens();
    if (moving) revealFrame = requestAnimationFrame(animateLens);
  }
  function queueLens() { if (!revealFrame) revealFrame = requestAnimationFrame(animateLens); }
  function moveLens(event) {
    if (event.pointerType === 'touch' || fullPortrait) return;
    const rect = portrait.getBoundingClientRect();
    targetLens = {
      x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)),
      radius: Math.min(112, rect.width * .3)
    };
    if (!pointerInside) { lens.x = targetLens.x; lens.y = targetLens.y; }
    pointerInside = true;
    portrait.classList.add('is-revealing');
    queueLens();
  }
  function hideLens() {
    pointerInside = false;
    targetLens.radius = 0;
    portrait.classList.remove('is-revealing');
    queueLens();
  }
  portrait.addEventListener('pointerenter', moveLens);
  portrait.addEventListener('pointermove', moveLens);
  portrait.addEventListener('pointerleave', hideLens);
  portrait.addEventListener('pointercancel', hideLens);
  portrait.addEventListener('click', () => {
    fullPortrait = !fullPortrait;
    portrait.classList.toggle('show-original', fullPortrait);
    portrait.setAttribute('aria-pressed', String(fullPortrait));
    hideLens();
    updateControls();
  });
  portrait.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      fullPortrait = false;
      portrait.classList.remove('show-original');
      portrait.setAttribute('aria-pressed', 'false');
      hideLens();
      updateControls();
    }
  });
  window.addEventListener('blur', hideLens);
  window.addEventListener('resize', hideLens);
  $('#publication-list').addEventListener('click', async e => {
    const citeButton = e.target.closest('[data-cite]');
    if(citeButton) {
      const panel = document.getElementById(`citation-${citeButton.dataset.cite}`);
      panel.hidden = !panel.hidden; citeButton.setAttribute('aria-expanded',String(!panel.hidden));
      citeButton.textContent = panel.hidden ? text('Cite +','引用 +') : text('Cite −','引用 −');
    }
    const copyButton = e.target.closest('[data-copy]');
    if(copyButton) {
      const paper = papers.find(p => p.id === copyButton.dataset.copy);
      try { await navigator.clipboard.writeText(citation(paper)); toast(text('Citation copied','引用已复制')); }
      catch (_) { const range = document.createRange(); range.selectNodeContents(copyButton.previousElementSibling); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); toast(text('Citation selected — press Ctrl/Cmd+C to copy','已选中引用，请按 Ctrl/Cmd+C 复制')); }
    }
  });
  if('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for(const entry of entries) if(entry.isIntersecting) document.querySelectorAll('nav a').forEach(a => { const active = a.hash === `#${entry.target.id}`; a.classList.toggle('active',active); if(active) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current'); });
    }, {rootMargin:'-12% 0px -62% 0px'});
    document.querySelectorAll('#about,#research,#publications,#experience').forEach(section => observer.observe(section));
  }
  try { const saved = localStorage.getItem('xin-language'); if(saved === 'zh') language = saved; } catch (_) {}
  setLanguage(language);
})();
