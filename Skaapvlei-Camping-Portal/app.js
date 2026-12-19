import {campingConfig} from './config.js';
import {limits, wholeCount, nightsBetween, estimateDiscountedStay, money, whatsappUrl, enquiryMessage} from './logic.js?v=bilingual';

const isAfrikaans = () => document.documentElement.lang.startsWith('af');
const label = (english, afrikaans) => isAfrikaans() ? afrikaans : english;
const $ = id => document.getElementById(id);
const people = $('people');
const nights = $('nights');
const rooftop = $('rooftop');
const arrival = $('arrival');
const departure = $('departure');
let manualNights = nights.value;
const form = $('enquiry-form');
const localTown = $('local-town');
const instagram = $('local-instagram');
const facebook = $('local-facebook');
const localEmail = $('local-email-link');
let currentMessage = '';
function localDate() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en', {timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date()).map(({type,value}) => [type,value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function dateSelection() {
  const today = localDate();
  arrival.min = today;
  departure.min = arrival.value || today;
  if (arrival.value && arrival.value < today) return {error: label('Choose an arrival date from today onward.', 'Kies vandag of ’n latere aankomsdatum.')};
  if (arrival.value || departure.value) {
    if (!arrival.value || !departure.value) return {error: label('Choose both arrival and departure dates, or clear both for a flexible estimate.', 'Kies albei datums of maak albei velde skoon vir ’n raming.')};
    const count = nightsBetween(arrival.value, departure.value);
    if (count === null) return {error: label('Departure must be after arrival, with a maximum stay of 365 nights.', 'Vertrek moet ná aankoms wees. Die maksimum verblyf is 365 nagte.')};
    return {count};
  }
  return {};
}

function update() {
  const dates = dateSelection();
  const dated = Boolean(arrival.value || departure.value);
  nights.disabled = dated;
  nights.value = dated ? (dates.count ?? '') : manualNights;
  const stay = estimateDiscountedStay(people.value, nights.value, campingConfig, rooftop.checked);
  const error = dates.error || (!stay.valid ? label('Enter whole numbers between 1–100 people and 1–365 nights.', 'Vul heelgetalle in vir 1–100 mense en 1–365 nagte.') : '');
  $('calculator-error').textContent = error;
  $('calculator-error').hidden = !error;
  people.setAttribute('aria-invalid', String(stay.people === null));
  nights.setAttribute('aria-invalid', String(!dated && stay.nights === null));
  document.querySelectorAll('[data-step]').forEach(button => {
    const [key, delta] = button.dataset.step.split(':');
    const input = $(key);
    const value = wholeCount(input.value, limits[key]);
    button.disabled = (key === 'nights' && dated) || value !== null && (Number(delta) < 0 ? value <= 1 : value >= limits[key]);
  });
  const rateReady = typeof campingConfig.ratePerPersonPerNight === 'number' && Number.isFinite(campingConfig.ratePerPersonPerNight) && campingConfig.ratePerPersonPerNight > 0;
  $('published-rate').textContent = rateReady ? money(campingConfig.ratePerPersonPerNight) : label('To be confirmed', 'Moet nog bevestig word');
  if (stay.valid) {
    const group = `${stay.people} ${stay.people === 1 ? label('person', 'persoon') : label('people', 'mense')}`;
    const duration = `${stay.nights} ${stay.nights === 1 ? label('night', 'nag') : label('nights', 'nagte')}`;
    $('calculation-summary').textContent = `${group} × ${duration}`;
    $('person-nights').textContent = `${stay.personNights} ${stay.personNights === 1 ? label('person-night', 'persoonnag') : label('person-nights', 'persoonnagte')}`;
    $('enquiry-stay').textContent = `${group} · ${duration}${dated ? ` · ${arrival.value} ${label('to', 'tot')} ${departure.value}` : ''}`;
    $('total').textContent = stay.total !== null ? money(stay.total) : label('Rate to be confirmed', 'Tarief moet nog bevestig word');
    $('rate-note').textContent = stay.total !== null ? `${money(stay.averageNightlyRate)} ${label('average per person per night before discounts.', 'gemiddeld per persoon per nag voor afslag.')}${stay.discountPercent ? ` ${label('Rooftop tent discount', 'Daktentafslag')}: −${money(stay.beforeDiscount - stay.total)}.` : ''}` : label('Your total will appear here once the per-person rate is supplied.', 'Die totaal verskyn sodra die tarief per persoon beskikbaar is.');
    currentMessage = enquiryMessage({afrikaans: isAfrikaans(), name: $('name').value, arrival: arrival.value, departure: departure.value, pitch: $('pitch').value, setup: rooftop.checked ? label('Rooftop tents only', 'Net daktente') : $('setup').value, notes: $('notes').value, stay, localTown: localTown.value, instagram: instagram.value, facebook: facebook.value});
    $('message-text').textContent = currentMessage;
  } else {
    $('calculation-summary').textContent = label('Check your group size and nights', 'Kontroleer die groepgrootte en aantal nagte');
    $('person-nights').textContent = '—';
    $('enquiry-stay').textContent = dates.error || label('Enter a valid group size and nights', 'Vul ’n geldige groepgrootte en aantal nagte in');
    $('total').textContent = label('Check your details', 'Kontroleer jou besonderhede');
    $('rate-note').textContent = dates.error || label('Use the People and Nights fields above to continue.', 'Vul Mense en Nagte hier bo in om voort te gaan.');
    $('message-text').textContent = label('Your enquiry will appear once your group size and nights are valid.', 'Jou navraag verskyn sodra die groepgrootte en aantal nagte geldig is.');
    currentMessage = '';
  }
  arrival.setAttribute('aria-invalid', String(Boolean(dates.error)));
  departure.setAttribute('aria-invalid', String(Boolean(dates.error)));
  const messageError = dates.error || (!stay.valid ? label('Please correct your group size and nights in the rate calculator.', 'Korrigeer die groepgrootte en aantal nagte in die sakrekenaar.') : '');
  localEmail.hidden = !localTown.value || Boolean(messageError);
  if (!localEmail.hidden) {
    localEmail.href = `mailto:bertiev70@gmail.com?subject=${encodeURIComponent(label('Skaapvlei local camping enquiry', 'Skaapvlei – plaaslike kampnavraag'))}&body=${encodeURIComponent(currentMessage)}`;
  } else {
    localEmail.removeAttribute('href');
  }
  $('enquiry-error').textContent = messageError;
  $('enquiry-error').hidden = !messageError;
  $('copy-enquiry').disabled = Boolean(messageError);
  const whatsapp = whatsappUrl(campingConfig.dedicatedWhatsappNumber, currentMessage);
  $('whatsapp-link').hidden = !whatsapp;
  if (whatsapp && !messageError) $('whatsapp-link').href = whatsapp;
  else $('whatsapp-link').removeAttribute('href');
  $('whatsapp-link').setAttribute('aria-disabled', String(Boolean(messageError)));
  $('contact-status').textContent = whatsapp ? label('Ready for camping enquiries', 'Gereed vir kampnavrae') : label('Number coming soon', 'Nommer volg binnekort');
  $('contact-instructions').textContent = whatsapp ? label('Build your enquiry below, then open it in WhatsApp using our dedicated camping contact. You review and send the message yourself.', 'Stel jou navraag op en maak dit in WhatsApp oop. Lees en stuur die boodskap self.') : label('Use the enquiry builder now and copy your message. Once the dedicated camping number is connected, you’ll be able to open the same message in WhatsApp.', 'Stel jou navraag op en kopieer die boodskap. Sodra die kampnommer gekoppel is, kan jy dieselfde boodskap in WhatsApp oopmaak.');
  $('rates-terms').textContent = (rateReady ? label('Nightly rates are per person. Groups using rooftop tents only receive 10% off the camping subtotal. ', 'Tariewe is per persoon per nag. Groepe wat net daktente gebruik, kry 10% afslag op die kampsubtotaal. ') : label('Rates are being finalised. ', 'Tariewe word nog vasgestel. ')) + label('Children’s rates, any extras, payment and cancellation terms must be confirmed with your enquiry. No booking or payment is made here.', 'Bevestig kindertariewe, ekstras, betaling en kansellasievoorwaardes wanneer jy navraag doen. Geen bespreking of betaling vind hier plaas nie.');
  $('manual-copy').hidden = true;
  $('copy-status').textContent = '';
}

document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
  const [key, delta] = button.dataset.step.split(':');
  const field = $(key);
  const value = wholeCount(field.value, limits[key]);
  field.value = value === null ? 1 : Math.min(limits[key], Math.max(1, value + Number(delta)));
  if (key === 'nights') manualNights = field.value;
  update();
}));
[people, rooftop, $('name'), arrival, departure, $('pitch'), $('setup'), $('notes'), localTown, instagram, facebook].forEach(input => input.addEventListener('input', update));

$('local-enquiry-link').addEventListener('click', () => {
  $('local-enquiry').open = true;
});

nights.addEventListener('input', () => {manualNights = nights.value; update();});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentMessage || dateSelection().error) return;
  try {
    await navigator.clipboard.writeText(currentMessage);
    $('copy-status').textContent = whatsappUrl(campingConfig.dedicatedWhatsappNumber, currentMessage) ? label('Enquiry copied. Paste it into your WhatsApp conversation. Nothing has been sent.', 'Navraag gekopieer. Plak dit in WhatsApp. Niks is gestuur nie.') : label('Enquiry copied. Paste it into WhatsApp when the dedicated camping number is available. Nothing has been sent.', 'Navraag gekopieer. Plak dit in WhatsApp sodra die kampnommer beskikbaar is. Niks is gestuur nie.');
  } catch {
    $('manual-message').value = currentMessage;
    $('manual-copy').hidden = false;
    $('manual-message').focus();
    $('manual-message').select();
    $('copy-status').textContent = label('Automatic copying is unavailable. Your message is selected below; copy it manually. Nothing has been sent.', 'Kopieer die gekose boodskap hieronder self. Niks is gestuur nie.');
  }
});
$('whatsapp-link').addEventListener('click', event => {
  if (!currentMessage || dateSelection().error) event.preventDefault();
});
const menu = document.querySelector('.menu-toggle');
const nav = $('main-nav');
function closeMenu() {menu.setAttribute('aria-expanded','false'); nav.classList.remove('open');}
menu.addEventListener('click', () => {const expanded = menu.getAttribute('aria-expanded') === 'true'; menu.setAttribute('aria-expanded', String(!expanded)); nav.classList.toggle('open', !expanded);});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {if(event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {closeMenu(); menu.focus();}});
update();

window.addEventListener('languagechange-site', update);
