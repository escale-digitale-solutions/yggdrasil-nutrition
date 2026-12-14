'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const page = document.body.dataset.page;
const money = n => Math.round(n).toLocaleString('fr-FR') + ' €';
const plans = {nutrition: [99, 79], equilibre: [139, 99]};

// Preserve URLs people saved from the previous single page.
function legacyLink() {
  const destinations = {approche: 'coach', tarifs: 'formules', questionnaire: 'questionnaire', 'rendez-vous': 'contact'};
  const section = location.hash.slice(1);
  if (page === 'index' && Object.hasOwn(destinations, section))
    location.replace(destinations[section] + '.html');
}
legacyLink();
window.addEventListener('hashchange', legacyLink);

const menu = $('.menu');
const expanded = el => el.getAttribute('aria-expanded') === 'true';
function openMenu(on) {
  menu.setAttribute('aria-expanded', String(on));
  menu.setAttribute('aria-label', on ? 'Fermer le menu' : 'Ouvrir le menu');
  $('#navigation').classList.toggle('open', on);
}
menu.addEventListener('click', event => {
  openMenu(!expanded(menu));
  if (expanded(menu) && event.detail === 0) $('#navigation a').focus();
});
matchMedia('(max-width:1080px)').addEventListener('change', () => openMenu(false));
document.addEventListener('focusin', e => {
  if (!e.target.closest('.header')) openMenu(false);
});

const spots = $$('.hotspot');
function closeDishes(restoreFocus = false) {
  for (const spot of spots) {
    if (expanded(spot) && restoreFocus) spot.focus({preventScroll:true});
    spot.setAttribute('aria-expanded', 'false');
    spot.nextElementSibling.hidden = true;
  }
}
for (const spot of spots) {
  const tip = spot.nextElementSibling;
  spot.addEventListener('click', () => {
    const on = !expanded(spot);
    closeDishes();
    spot.setAttribute('aria-expanded', String(on));
    tip.hidden = !on;
  });
  tip.querySelector('.close').addEventListener('click', () => closeDishes(true));
}
document.addEventListener('click', e => {
  if (!e.target.closest('.header') || e.target.closest('.header a')) openMenu(false);
  if (!e.target.closest('.hotspot,.tip')) closeDishes();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (expanded(menu)) { openMenu(false); menu.focus(); }
  else closeDishes(true);
});
window.addEventListener('pageshow', () => {openMenu(false); closeDishes();});

function budget() {
  const duration = $('#duree');
  const months = Number(duration.value);
  const rows = $$('.total');
  $('#months').textContent = months + ' mois';
  duration.setAttribute('aria-valuetext', months + ' mois');
  duration.style.setProperty('--amount', (months - 3) / 9 * 100 + '%');
  Object.values(plans).forEach(([start, next], i) => {
    const rest = months - 3;
    rows[i].querySelector('small').textContent = '3 × ' + money(start) + (rest ? ' + ' + rest + ' × ' + money(next) : '');
    rows[i].querySelector('strong').textContent = money(3 * start + rest * next);
  });
}
if (page === 'formules') {
  $('#duree').addEventListener('input', budget);
  window.addEventListener('pageshow', budget);
}

let timer;
function notify(msg) {
  $('.notice').textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => { $('.notice').textContent = ''; }, 3500);
}
async function copy(value, success) {
  try {
    await navigator.clipboard.writeText(value);
    notify(success);
  } catch {
    const box = $('#message-text');
    box.value = value;
    box.hidden = false;
    box.focus();
    box.select();
    notify('Texte sélectionné. Utilisez la commande Copier.');
  }
}
if (page === 'contact') {
  const topic = $('#topic');
  const timing = $('#timing');
  const email = $('#direct-email span').textContent.trim();
  const choice = new URLSearchParams(location.search).get('formule');
  if ([...topic.options].some(o => o.value === choice)) topic.value = choice;
  let message = '';
  function prepare() {
    const type = topic.value;
    const label = topic.selectedOptions[0].textContent;
    const subject = type === 'decouverte' ? 'Premier échange' : label;
    let summary = '';
    if (Object.hasOwn(plans, type)) {
      const [price, later] = plans[type];
      summary = money(price) + '/mois pendant 3 mois (' + money(price * 3) + ' au total), puis ' + money(later) + '/mois sans engagement.';
    } else if (type === 'bien-etre') summary = '49 € la séance, sans abonnement.';
    else if (type === 'pack') summary = '250 € les 10 séances, sans abonnement.';
    $('#recap').textContent = summary;
    message = 'Bonjour Olivier,\r\n\r\nJe souhaite convenir d’un premier échange de 30 minutes.\r\n' +
      (type === 'decouverte' ? 'J’aimerais votre aide pour choisir une formule.' : 'La formule qui m’intéresse est « ' + label + ' ».') +
      (timing.value ? '\r\nJe suis disponible de préférence ' + timing.value.toLocaleLowerCase('fr-FR') + ' (heure de Paris).' : '') +
      '\r\nPourriez-vous me proposer un créneau ?\r\n\r\nMerci et à bientôt.';
    const href = 'mailto:' + email + '?subject=' + encodeURIComponent('Demande de rendez-vous · ' + subject) + '&body=' + encodeURIComponent(message);
    $('#compose').href = href;
    $('#direct-email').href = href;
    $('#message-text').hidden = true;
  }
  [topic,timing].forEach(field => field.addEventListener('change', prepare));
  $('#copy-email').addEventListener('click', () => copy(email, 'Adresse e-mail copiée.'));
  $('#copy-message').addEventListener('click', () => copy(message, 'Message copié.'));
  window.addEventListener('pageshow', prepare);
  prepare();
}

$('#print-form')?.addEventListener('click', () => window.print());

// Google Forms loads only on request or after explicit opt-in.
const dialog = $('#cookie-dialog');
const consentKey = 'yggdrasil-forms-v2';
const categories = ['external'];
function formAllowed() {
  try {
    const prefs = JSON.parse(localStorage.getItem(consentKey));
    return prefs?.expires > Date.now() && prefs.external === true;
  } catch { return false; }
}
function showForm(focus) {
  const host = $('#form-host');
  if (!host || host.firstChild) return;
  const frame = document.createElement('iframe');
  frame.title = 'Questionnaire de préconsultation – Suivi nutritionnel';
  frame.referrerPolicy = 'no-referrer';
  frame.src = 'https://docs.google.com/forms/d/e/1FAIpQLSdWl5KguLbpGtYlg6aGsEL_QxqRK5PBuFZMhhqARclojJ1vQg/viewform?embedded=true';
  $('#form-intro').hidden = true;
  $('.form-box').classList.add('loaded');
  host.append(frame);
  if (focus) {
    frame.focus({preventScroll:true});
    $('.form-link').scrollIntoView({block:'start'});
  }
}
if (page === 'questionnaire') {
  $('#show-form').hidden = false;
  $('#show-form').addEventListener('click', () => showForm(true));
  if (formAllowed()) showForm(false);
}
$$('[data-cookies]').forEach(button => button.addEventListener('click', () => {
  let prefs;
  try { prefs = JSON.parse(localStorage.getItem(consentKey)); } catch {}
  for (const name of categories) $('#consent-' + name).checked = prefs?.expires > Date.now() && !!prefs[name];
  dialog.showModal();
}));
$('#save-consent').addEventListener('click', () => {
  const expiration = new Date();
  expiration.setMonth(expiration.getMonth()+6);
  const prefs = {essential:true,expires:expiration.getTime()};
  for (const name of categories) prefs[name] = $('#consent-' + name).checked;
  try {localStorage.setItem(consentKey, JSON.stringify(prefs)); dialog.close(); if (prefs.external) showForm(false); notify('Préférences enregistrées.');}
  catch {notify('Le stockage local est indisponible.');}
});
$('#clear-consent').addEventListener('click', () => {
  try {localStorage.removeItem(consentKey); dialog.close(); notify('Préférences effacées.');}
  catch {notify('Le stockage local est indisponible.');}
});
