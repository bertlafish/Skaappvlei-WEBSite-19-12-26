// Approved camping rate: R100 per person per night.
// Supply the dedicated business WhatsApp number when available.
// Never add a personal phone number. Phone format: country code + digits, no + or spaces.
// A null phone number keeps WhatsApp unavailable while enquiries can still be copied.
export const campingConfig = Object.freeze({
  ratePerPersonPerNight: 100,
  shortStayAnchor: Object.freeze({nights: 3, nightlyRate: 80}),
  longStayAnchor: Object.freeze({nights: 30, nightlyRate: 50}),
  rooftopDiscountPercent: 10,
  dedicatedWhatsappNumber: null
});
