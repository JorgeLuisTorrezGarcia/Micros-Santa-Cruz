const finder = document.querySelector<HTMLElement>('.finder')!;
const search = finder.querySelector('input')!;
const lines = document.getElementById('lines')!;
const count = document.getElementById('count')!;
const unit = document.getElementById('unit')!;
const empty = document.getElementById('empty')!;
const views = document.querySelector<HTMLElement>('.views')!;
const [grid, compact] = views.querySelectorAll('button');

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
}

const entries = Array.from(lines.querySelectorAll('li'), entry => {
  const name = normalize(entry.querySelector('strong')!.textContent ?? '');
  return { entry, name, number: name.match(/\d+/)?.[0] };
});

function filterLines() {
  const terms = normalize(search.value).split(/\s+/);
  let matches = 0;
  for (const { entry, name, number } of entries) {
    entry.hidden = !terms.every(term => /^\d+$/.test(term) ? number === term : name.includes(term));
    if (!entry.hidden) matches++;
  }
  count.textContent = String(matches);
  unit.textContent = search.value.trim() ? (matches === 1 ? 'resultado' : 'resultados') : 'líneas y variantes';
  empty.hidden = matches > 0;
}

finder.hidden = false;
search.addEventListener('input', filterLines);
window.addEventListener('pageshow', filterLines);

function setQuery(value: string) {
  search.value = value;
  filterLines();
  search.focus();
}

finder.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => setQuery(button.textContent.trim()));
});
empty.querySelector('button')!.addEventListener('click', () => setQuery(''));

views.hidden = false;
for (const button of [grid, compact]) {
  button.addEventListener('click', () => {
    lines.classList.toggle('compact', button === compact);
    grid.setAttribute('aria-pressed', String(button === grid));
    compact.setAttribute('aria-pressed', String(button === compact));
  });
}

const sections = document.getElementById('sections')!;
const closeMenu = () => sections.hidePopover?.();
sections.addEventListener('click', closeMenu);
window.matchMedia('(max-width: 900px)').addEventListener('change', closeMenu);

const back = document.querySelector<HTMLAnchorElement>('.back')!;
back.addEventListener('click', event => {
  event.preventDefault();
  search.focus({ preventScroll: true });
  search.select();
  search.scrollIntoView({ block: 'center' });
});
new IntersectionObserver(([field]) => {
  back.hidden = field.isIntersecting;
}).observe(search);
