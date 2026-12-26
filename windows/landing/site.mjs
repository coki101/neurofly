import { confirmedLaunch } from './site-config.mjs';
import { mountNeuroVisuals } from '../assets/neurofly/components/visuals.mjs';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
document.body.classList.add('enhanced');

// A real, keyboard-operable mobile menu with no off-screen focus traps.
const toggle = $('.menu-toggle');
const nav = $('#site-nav');
function setMenu(open, restoreFocus = false) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('open', open);
  if (restoreFocus) toggle.focus();
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false, true); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.site-header')) setMenu(false); }, { passive: true });
matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

const launch = confirmedLaunch();
const ca = $('#ca-value');
const copy = $('.copy-ca');
const feedback = $('#copy-feedback');
const buy = $('.buy-in');
if (launch.ca) {
  ca.textContent = 'CA: ' + launch.ca;
  $('.contract').setAttribute('data-announced', '');
  $('#token-state').textContent = launch.ticker || 'Contract announced';
  copy.disabled = false;
  copy.title = 'Copy full contract address';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(launch.ca);
      feedback.textContent = 'Contract address copied.';
      copy.title = 'Copied';
      setTimeout(() => { copy.title = 'Copy full contract address'; }, 1800);
    } catch {
      feedback.textContent = 'Clipboard unavailable. Select and copy the full address manually.';
      copy.title = 'Clipboard unavailable; select the displayed address';
    }
  });
  buy.disabled = !launch.buyUrl;
  buy.title = launch.buyUrl ? 'Open the confirmed token page' : 'Official purchase link not announced';
  if (launch.buyUrl) {
    const link = document.createElement('a');
    link.className = 'buy-in';
    link.href = launch.buyUrl;
    link.rel = 'noopener noreferrer';
    link.textContent = 'Buy-in';
    buy.replaceWith(link);
  }
}
if (launch.officialX) {
  for (const slot of $$('[data-x-slot]')) {
    const link = document.createElement('a');
    link.href = launch.officialX;
    link.className = 'social-icon';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', 'Official NeuroFly on X');
    link.title = 'Official NeuroFly on X';
    link.append(...slot.childNodes);
    slot.replaceWith(link);
  }
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 901px) and (pointer: fine)');
const hero = $('.hero');
let stopParallax, wing;
function configureMotion() {
  stopParallax?.(); stopParallax = undefined;
  wing?.remove(); wing = undefined;
  if (reduced.matches || !desktop.matches || navigator.connection?.saveData) return;
  stopParallax = mountNeuroVisuals(hero);
  // A soft clipped layer of the original generated hero provides wing-area
  // micro-motion; it is an artistic lighting/motion effect, not a rigged fly.
  wing = $('.hero-art').cloneNode(true);
  wing.className = 'wing-slice';
  wing.removeAttribute('data-nf-parallax');
  wing.querySelector('img').removeAttribute('fetchpriority');
  $('.hero-art').after(wing);
}
configureMotion();
reduced.addEventListener('change', configureMotion);
desktop.addEventListener('change', configureMotion);
document.addEventListener('visibilitychange', () => document.body.classList.toggle('page-hidden', document.hidden));

// Visibility-driven enhancement. The final metric values are already in the
// static HTML and remain correct with JS disabled or reduced motion enabled.
function animateCount(node) {
  if (reduced.matches) return;
  const target = Number(node.dataset.count);
  if (!Number.isFinite(target)) return;
  const started = performance.now();
  const formatter = new Intl.NumberFormat('en-US');
  const step = now => {
    if (reduced.matches || document.hidden) { node.textContent = formatter.format(target); return; }
    const p = Math.min(1, (now - started) / 850);
    node.textContent = formatter.format(Math.round(target * (1 - (1 - p) ** 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
if ('IntersectionObserver' in window) {
  const countObserver = new IntersectionObserver(records => records.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) { $$('[data-count]', target).forEach(animateCount); countObserver.unobserve(target); }
  }), { threshold: .22 });
  countObserver.observe($('.metrics'));
  const entryObserver = new IntersectionObserver(records => records.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.classList.add('in-view');
    target.classList.toggle('motion-paused', !isIntersecting);
  }), { threshold: .08 });
  $$('.frontier-card,.timeline-item,.hero,.earn-flow,.roadmap').forEach(el => entryObserver.observe(el));
} else $$('.frontier-card,.timeline-item').forEach(el => el.classList.add('in-view'));

for (const card of $$('.frontier-card')) {
  card.addEventListener('pointermove', e => {
    if (reduced.matches || !desktop.matches) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--card-x', ((e.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
    card.style.setProperty('--card-y', ((e.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
  }, { passive: true });
}
