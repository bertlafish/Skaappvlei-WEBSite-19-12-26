export const limits = Object.freeze({people: 100, nights: 365});

export function wholeCount(value, maximum) {
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const number = Number(raw);
  return Number.isSafeInteger(number) && number >= 1 && number <= maximum ? number : null;
}

export function estimateStay(peopleValue, nightsValue, rate) {
  const people = wholeCount(peopleValue, limits.people);
  const nights = wholeCount(nightsValue, limits.nights);
  if (people === null || nights === null) return {valid: false, people, nights, personNights: null, total: null};
  const rateAvailable = typeof rate === 'number' && Number.isFinite(rate) && rate > 0;
  return {valid: true, people, nights, personNights: people * nights, total: rateAvailable ? Math.round(people * nights * rate * 100) / 100 : null};
}

export function estimateDiscountedStay(people, nights, config, rooftop = false) {
  const stay = estimateStay(people, nights, null);
  if (!stay.valid) return stay;
  const short = config.shortStayAnchor;
  const long = config.longStayAnchor;
  const shortTotal = short.nights * short.nightlyRate;
  const longTotal = long.nights * long.nightlyRate;
  const perPerson = stay.nights < short.nights ? stay.nights * config.ratePerPersonPerNight
    : stay.nights >= long.nights ? stay.nights * long.nightlyRate
    : shortTotal + (longTotal - shortTotal) * (stay.nights - short.nights) / (long.nights - short.nights);
  const perPersonCents = Math.round(perPerson * 100);
  const subtotalCents = perPersonCents * stay.people;
  const discountPercent = rooftop ? config.rooftopDiscountPercent : 0;
  const total = Math.round(subtotalCents * (100 - discountPercent) / 100) / 100;
  return {...stay, total, beforeDiscount: subtotalCents / 100, averageNightlyRate: perPersonCents / 100 / stay.nights, discountPercent};
}

export function nightsBetween(arrival, departure) {
  const day = 86400000;
  const parse = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const ms = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === value ? ms : NaN;
  };
  const nights = (parse(departure) - parse(arrival)) / day;
  return Number.isInteger(nights) && nights > 0 && nights <= limits.nights ? nights : null;
}

export function money(value) {
  return new Intl.NumberFormat('en-ZA', {style: 'currency', currency: 'ZAR', minimumFractionDigits: 2, maximumFractionDigits: 2}).format(value);
}

export function whatsappUrl(number, message) {
  if (typeof number !== 'string' || !/^[1-9]\d{7,14}$/.test(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function enquiryMessage({afrikaans = false, name, arrival, departure, pitch = "", setup, notes, stay, localTown = "", instagram = "", facebook = ""}) {
  if (afrikaans) {
    const lines = [
      name.trim() ? `Goeiedag Skaapvlei, my naam is ${name.trim()}.` : 'Goeiedag Skaapvlei!',
      `Ek wil navraag doen oor kampering vir ${stay.people} ${stay.people === 1 ? 'persoon' : 'mense'} vir ${stay.nights} ${stay.nights === 1 ? 'nag' : 'nagte'}.`,
      `Aankomsdatum: ${arrival || 'buigsaam / nog te bevestig'}.`
    ];
    if (departure) lines.push(`Vertrekdatum: ${departure}.`);
    lines.push(`Kamptoerusting: ${setup}.`, `Verkose kampplek: ${pitch.trim() || 'enige beskikbare staanplek'}.`);
    if (localTown) {
      lines.push(`Ek woon in ${localTown}. Bevestig asseblief of ek vir die plaaslike tarief kwalifiseer en of die datums beskikbaar is.`);
      if (instagram.trim()) lines.push(`Instagram-profiel: ${instagram.trim()}`);
      if (facebook.trim()) lines.push(`Facebook-profiel: ${facebook.trim()}`);
    } else {
      lines.push(stay.total === null ? 'Bevestig asseblief die tarief en totale koste.' : `Geraamde koste: ${money(stay.total)}, onderhewig aan bevestiging.`);
    }
    if (notes.trim()) lines.push(`Bykomende besonderhede: ${notes.trim()}`);
    lines.push('Bevestig asseblief beskikbaarheid, geriewe, toegang, voertuigvereistes, kampreëls, betaling en kansellasievoorwaardes. Dankie!');
    return lines.join('\n');
  }
  const greeting = name.trim() ? `Hi Skaapvlei Camping, my name is ${name.trim()}.` : 'Hi Skaapvlei Camping!';
  const peopleWord = stay.people === 1 ? 'person' : 'people';
  const nightWord = stay.nights === 1 ? 'night' : 'nights';
  const lines = [greeting, `I would like to enquire about camping for ${stay.people} ${peopleWord} for ${stay.nights} ${nightWord}.`, `Preferred arrival: ${arrival || 'flexible / to be confirmed'}.`, `Camping setup: ${setup}.`];
  if (departure) lines.splice(3, 0, `Preferred departure: ${departure}.`);
  lines.push(`Preferred camping spot: ${pitch.trim() || "any available spot"}.`);
  if (localTown) {
    lines.push(`I live in ${localTown}. Please confirm eligibility for the local camping rate and the requested dates.`);
    if (instagram.trim()) lines.push(`Instagram profile: ${instagram.trim()}`);
    if (facebook.trim()) lines.push(`Facebook profile: ${facebook.trim()}`);
  } else if (stay.total !== null) {
    lines.push(`Website estimate: ${money(stay.total)}, subject to confirmation.`);
  }
  else lines.push('Please confirm your per-person nightly rate and total cost.');
  if (notes.trim()) lines.push(`Additional details: ${notes.trim()}`);
  lines.push('Please confirm availability, facilities, access and vehicle requirements, camping rules, and payment / cancellation terms. Thank you!');
  return lines.join('\n');
}
