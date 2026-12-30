const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Header matches the section underneath it */
const top_ = $('.top');
const toneAt = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) top_.dataset.tone = e.target.dataset.tone;
}, { rootMargin: '-38px 0px -95% 0px' });
$$('main [data-tone], .foot').forEach((el) => toneAt.observe(el));

/* Phone menu */
const toggle = $('.top__toggle');
const setMenu = (open) => {
  top_.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.textContent = open ? 'Close' : 'Menu';
};
toggle.addEventListener('click', () => setMenu(!top_.classList.contains('is-open')));
$('.top__nav').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && top_.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});

/* The lights come on when the gym scrolls into view */
const stage = $('.stage');
const room = $('.stage__room');
if (!calm && 'IntersectionObserver' in window) {
  for (const side of ['l', 'r']) {
    const d = document.createElement('div');
    d.className = `dark dark--${side}`;
    $('.stage__spot').before(d);
  }
  stage.classList.add('is-off');
  const seen = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    const img = $('img', room);
    try { await img.decode(); } catch { /* show the room anyway */ }
    stage.classList.replace('is-off', 'is-on');
  }, { threshold: 0.5 });
  seen.observe(stage);
}

/* Markers: put the light on one piece of equipment at a time */
const pins = $$('.pin');
const kit = $$('.kit li');
const reach = [[17, 44], [13, 30], [8, 17], [17, 42], [9, 28], [11, 36]];
const pan = $('.stage__pan');
const light = (i) => {
  pins.forEach((p, n) => p.classList.toggle('is-lit', n === i));
  kit.forEach((k, n) => k.classList.toggle('is-lit', n === i));
  stage.classList.toggle('is-spot', i > -1);
  if (i < 0) return;
  const at = getComputedStyle(pins[i]);
  const spot = $('.stage__spot').style;
  spot.setProperty('--sx', at.getPropertyValue('--x'));
  spot.setProperty('--sy', at.getPropertyValue('--y'));
  spot.setProperty('--rx', `${reach[i][0]}%`);
  spot.setProperty('--ry', `${reach[i][1]}%`);
};
const mouse = matchMedia('(hover: hover)').matches;
pins.forEach((p, i) => {
  p.addEventListener('focus', () => light(i));
  p.addEventListener('blur', () => light(-1));
  if (mouse) {
    p.addEventListener('pointerenter', () => light(i));
    p.addEventListener('pointerleave', () => light(-1));
  }
  p.addEventListener('click', () => {
    p.focus({ preventScroll: true });
    light(i);
    if (pan.scrollWidth > pan.clientWidth) {
      pan.scrollTo({ left: p.offsetLeft + p.offsetWidth / 2 - pan.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
    }
  });
});
if (mouse) kit.forEach((k, i) => {
  k.addEventListener('pointerenter', () => light(i));
  k.addEventListener('pointerleave', () => light(-1));
});
room.addEventListener('click', (e) => { if (!e.target.closest('.pin')) light(-1); });
/* Phones start on the rack, with more room visible on both sides */
const aim = () => { if (pan.scrollWidth > pan.clientWidth) pan.scrollLeft = pan.scrollWidth * 0.42 - pan.clientWidth / 2; };
aim();
$('img', room).addEventListener('load', aim, { once: true });

/* Photo viewer */
const PHOTOS = [
  ['room', 2800, 'The gym, facing the rack'],
  ['far-side', 1334, 'The other side of the room'],
  ['sauna', 1400, 'The sauna'],
  ['rack', 1500, 'Smith machine and power rack'],
  ['leg-press', 1400, 'Leg press and hack squat'],
  ['rower', 1400, 'Rogue Echo rower'],
];
const viewer = $('.viewer');
let shown = 0;
const show = (i) => {
  shown = (i + PHOTOS.length) % PHOTOS.length;
  const [file, width, caption] = PHOTOS[shown];
  $('.viewer__img').innerHTML =
    `<picture><source type="image/avif" srcset="images/${file}-${width}.avif"><img src="images/${file}.jpg" alt="${caption}"></picture>`;
  $('.viewer__foot p').textContent = `${caption} (${shown + 1} of ${PHOTOS.length})`;
};
$$('[data-photo]').forEach((b) => b.addEventListener('click', () => {
  show(PHOTOS.findIndex(([f]) => f === b.dataset.photo));
  viewer.showModal();
}));
$('.viewer__x').addEventListener('click', () => viewer.close());
$('.viewer__img').addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') viewer.close(); });
$$('[data-step]').forEach((b) => b.addEventListener('click', () => show(shown + Number(b.dataset.step))));
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') show(shown + 1);
  if (e.key === 'ArrowLeft') show(shown - 1);
});

/* "Ask about..." links pick the matching option in the form */
$$('[data-interest]').forEach((a) => a.addEventListener('click', () => {
  const option = $$('.form [name="interest"]').find((r) => r.value === a.dataset.interest);
  if (option) option.checked = true;
}));

/* Contact form: send without leaving the page. If JS is off it posts to Formspree normally. */
const form = $('.form');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = $('.form__note');
  const button = $('button', form);
  button.disabled = true;
  button.textContent = 'Sending';
  note.textContent = '';
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.classList.add('is-sent');
    note.textContent = 'Sent. Blake will get back to you within 24 hours.';
    note.tabIndex = -1;
    note.focus();
  } catch {
    note.textContent = 'That didn’t send. Check your connection and try again, or email blake@johnsonperformanceco.com.';
    button.disabled = false;
    button.textContent = 'Send to Blake';
  }
});

/* Phones: keep the booking button in reach, except where one is already on screen */
const bar = $('.bar');
const near = new Set();
new IntersectionObserver((entries) => {
  for (const e of entries) near[e.isIntersecting ? 'add' : 'delete'](e.target);
  bar.hidden = near.size > 0;
}).observe($('.hero__go'));
const nearContact = new IntersectionObserver((entries) => {
  for (const e of entries) near[e.isIntersecting ? 'add' : 'delete'](e.target);
  bar.hidden = near.size > 0;
});
[$('.contact'), $('.foot')].forEach((el) => nearContact.observe(el));
