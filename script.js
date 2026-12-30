const $ = id => document.getElementById(id);
const track = $('track'), pages = [...track.children];
const slug = p => p.id.slice(2);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = 0;

// The edition date is always today, in the visitor's time zone
const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
document.querySelectorAll('time').forEach(t => t.textContent = today);

$('tabs').innerHTML = pages.map(p => `<a href="#${slug(p)}">${p.dataset.name}</a>`).join('');
const tabs = [...$('tabs').children];
const leftOf = i => pages[i].offsetLeft - pages[0].offsetLeft;

// Match the track height, buttons, tabs and focus order to the current page
function sync() {
  track.style.height = pages[cur].offsetHeight + 'px';
  $('num').textContent = `Page ${cur + 1} of ${pages.length}, ${pages[cur].dataset.name}`;
  $('prev').disabled = cur === 0;
  $('next').disabled = cur === pages.length - 1;
  tabs.forEach((t, i) => i === cur ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  pages.forEach((p, i) => { p.inert = i !== cur; });
}
function go(i, jump) {
  i = Math.max(0, Math.min(pages.length - 1, i));
  track.scrollTo({ left: leftOf(i), behavior: calm || jump ? 'instant' : 'smooth' });
}
track.addEventListener('scroll', () => {
  const step = leftOf(1);
  if (!step) return;
  const i = Math.round(track.scrollLeft / step);
  if (i === cur) return;
  cur = i;
  sync();
  history.replaceState(null, '', '#' + slug(pages[cur]));
  if ($('open').getBoundingClientRect().top < 0) $('open').scrollIntoView();
}, { passive: true });

// Open and roll up
function open(at = 0) {
  $('closed').hidden = true;
  $('open').hidden = false;
  cur = at;
  sync();
  go(at, true);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $('sheet').classList.remove('furled');
    if (calm) return;
    const box = $('sheet').getBoundingClientRect();
    const y = n => ({ transform: `translateY(${n}px)`, opacity: 1 });
    $('curl').animate([y(box.top), y(box.bottom)], { duration: 1300, easing: 'cubic-bezier(.6,0,.2,1)' });
  }));
}
$('openBtn').onclick = $('roll').onclick = () => open();
$('close').onclick = () => {
  $('open').hidden = true;
  $('closed').hidden = false;
  $('sheet').classList.add('furled');
  history.replaceState(null, '', location.pathname + location.search);
  scrollTo(0, 0);
  $('openBtn').focus({ preventScroll: true });
};

// Buttons, tabs, arrow keys, mouse drag (touch uses native scrolling)
$('prev').onclick = () => go(cur - 1);
$('next').onclick = () => go(cur + 1);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  const i = a ? pages.findIndex(p => '#' + slug(p) === a.getAttribute('href')) : -1;
  if (i < 0) return;
  e.preventDefault();
  go(i);
});
addEventListener('keydown', e => {
  if ($('open').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); go(cur + d); }
});
let x0 = null;
track.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') x0 = e.clientX; });
addEventListener('pointerup', e => {
  if (x0 === null) return;
  const d = e.clientX - x0;
  x0 = null;
  if (Math.abs(d) > 60) go(cur + (d < 0 ? 1 : -1));
});
track.addEventListener('dragstart', e => e.preventDefault());

// Any change in page height (stories unfolding, fonts, images) or width
const ro = new ResizeObserver(() => { if (!$('open').hidden) sync(); });
pages.forEach(p => ro.observe(p));
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width || $('open').hidden) return;
  width = innerWidth;
  go(cur, true);
});

// Direct links such as #workshop open the paper at that page
function fromHash() {
  const i = pages.findIndex(p => '#' + slug(p) === location.hash);
  if (i < 0) return;
  if ($('open').hidden) open(i); else go(i);
}
addEventListener('hashchange', fromHash);
fromHash();
