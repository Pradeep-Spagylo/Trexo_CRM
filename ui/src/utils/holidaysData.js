/**
 * holidaysData.js
 * Official Indian National Holidays & Tamil Nadu State Public & Festival Holidays
 * Company Policy: Saturdays & Sundays are always company weekly leaves.
 */

export const HOLIDAYS_DATABASE = [
  // ── 2025 HOLIDAYS ──
  { date: '2025-01-01', name: "New Year's Day", category: 'Public Holiday', icon: '🎉', description: 'First day of the Gregorian year' },
  { date: '2025-01-14', name: 'Bhogi Festival', category: 'Tamil Nadu Festival', icon: '🔥', description: 'First day of Pongal festival celebrating new beginnings' },
  { date: '2025-01-15', name: 'Pongal / Thai Pongal', category: 'Tamil Nadu Festival', icon: '🌾', description: 'Grand harvest festival of Tamil Nadu thanking the Sun God' },
  { date: '2025-01-16', name: 'Thiruvalluvar Day', category: 'Tamil Nadu Festival', icon: '📜', description: 'Dedicated to the venerable Tamil poet and philosopher Thiruvalluvar' },
  { date: '2025-01-17', name: 'Uzhavar Thirunal / Kaanum Pongal', category: 'Tamil Nadu Festival', icon: '🌱', description: "Farmers' Day and family reunion festival in Tamil Nadu" },
  { date: '2025-01-26', name: 'Republic Day', category: 'National Holiday', icon: '🇮🇳', description: 'Celebrates the enactment of the Constitution of India (1950)' },
  { date: '2025-02-11', name: 'Thaipusam', category: 'Tamil Nadu Festival', icon: '✨', description: 'Tamil Hindu festival honoring Lord Murugan' },
  { date: '2025-02-26', name: 'Maha Shivaratri', category: 'Religious Holiday', icon: '🕉️', description: 'Great Night of Lord Shiva celebrated across India' },
  { date: '2025-03-14', name: 'Holi', category: 'Festival Holiday', icon: '🎨', description: 'Festival of colors and spring' },
  { date: '2025-03-30', name: 'Telugu New Year (Ugadi)', category: 'Public Holiday', icon: '🌸', description: 'New year day for Telugu and Kannada speaking communities' },
  { date: '2025-03-31', name: 'Ramzan (Id-ul-Fitr)', category: 'Religious Holiday', icon: '🌙', description: 'Islamic festival marking the end of the Holy month of Ramadan' },
  { date: '2025-04-14', name: 'Tamil New Year (Puthandu) & Ambedkar Jayanti', category: 'Tamil Nadu Festival', icon: '🥭', description: 'First day of the Tamil month Chithirai and Dr. B.R. Ambedkar Jayanti' },
  { date: '2025-04-18', name: 'Good Friday', category: 'Public Holiday', icon: '✝️', description: 'Christian holiday commemorating the crucifixion of Jesus Christ' },
  { date: '2025-05-01', name: 'May Day (Labour Day)', category: 'National Holiday', icon: '🛠️', description: 'International Workers Day honoring the labor movement' },
  { date: '2025-06-07', name: 'Bakrid (Id-ul-Zuha)', category: 'Religious Holiday', icon: '🐑', description: 'Feast of the Sacrifice observed by Muslim communities' },
  { date: '2025-07-06', name: 'Muharram', category: 'Religious Holiday', icon: '🕌', description: 'First month of the Islamic calendar' },
  { date: '2025-08-15', name: 'Independence Day', category: 'National Holiday', icon: '🇮🇳', description: 'Commemorates Indias independence from British rule in 1947' },
  { date: '2025-08-16', name: 'Krishna Jayanti (Gokulashtami)', category: 'Religious Holiday', icon: '🦚', description: 'Celebrates the birth of Lord Krishna' },
  { date: '2025-08-27', name: 'Vinayagar Chaturthi', category: 'Tamil Nadu Festival', icon: '🐘', description: 'Celebrates the birth of Lord Ganesha' },
  { date: '2025-09-05', name: 'Milad-un-Nabi', category: 'Religious Holiday', icon: '🕊️', description: 'Birth anniversary of Prophet Muhammad' },
  { date: '2025-10-01', name: 'Ayudha Pooja / Saraswathi Pooja', category: 'Tamil Nadu Festival', icon: '📚', description: 'Worship of implements, tools, books and Goddess Saraswathi' },
  { date: '2025-10-02', name: 'Mahatma Gandhi Jayanti & Vijaya Dasami', category: 'National Holiday', icon: '👓', description: 'Birth anniversary of Mahatma Gandhi & victory of good over evil' },
  { date: '2025-10-20', name: 'Deepavali (Diwali)', category: 'Festival Holiday', icon: '🪔', description: 'Festival of lights celebrating victory of light over darkness' },
  { date: '2025-12-25', name: 'Christmas Day', category: 'Public Holiday', icon: '🎄', description: 'Celebrates the birth of Jesus Christ' },

  // ── 2026 HOLIDAYS ──
  { date: '2026-01-01', name: "New Year's Day", category: 'Public Holiday', icon: '🎉', description: 'First day of the Gregorian year' },
  { date: '2026-01-14', name: 'Bhogi Festival', category: 'Tamil Nadu Festival', icon: '🔥', description: 'First day of Pongal festival celebrating new beginnings' },
  { date: '2026-01-15', name: 'Pongal / Thai Pongal', category: 'Tamil Nadu Festival', icon: '🌾', description: 'Grand harvest festival of Tamil Nadu thanking the Sun God' },
  { date: '2026-01-16', name: 'Thiruvalluvar Day', category: 'Tamil Nadu Festival', icon: '📜', description: 'Honors the venerable Tamil sage and poet Thiruvalluvar' },
  { date: '2026-01-17', name: 'Uzhavar Thirunal / Kaanum Pongal', category: 'Tamil Nadu Festival', icon: '🌱', description: "Farmers' Day and celebration of community in Tamil Nadu" },
  { date: '2026-01-26', name: 'Republic Day', category: 'National Holiday', icon: '🇮🇳', description: 'Celebrates the enactment of the Constitution of India' },
  { date: '2026-02-01', name: 'Thaipusam', category: 'Tamil Nadu Festival', icon: '✨', description: 'Celebrated by the Tamil community during the full moon in the month of Thai' },
  { date: '2026-02-15', name: 'Maha Shivaratri', category: 'Religious Holiday', icon: '🕉️', description: 'Night dedicated to the worship of Lord Shiva' },
  { date: '2026-03-04', name: 'Holi', category: 'Festival Holiday', icon: '🎨', description: 'Festival of vibrant colors' },
  { date: '2026-03-20', name: 'Telugu New Year (Ugadi)', category: 'Public Holiday', icon: '🌸', description: 'Telugu and Kannada New Year' },
  { date: '2026-03-21', name: 'Ramzan (Id-ul-Fitr)', category: 'Religious Holiday', icon: '🌙', description: 'Islamic festival marking the end of Ramadan' },
  { date: '2026-04-03', name: 'Good Friday', category: 'Public Holiday', icon: '✝️', description: 'Christian holiday commemorating the crucifixion of Jesus Christ' },
  { date: '2026-04-05', name: 'Easter Sunday', category: 'Public Holiday', icon: '🐣', description: 'Celebration of the resurrection of Jesus Christ' },
  { date: '2026-04-14', name: 'Tamil New Year (Puthandu) & Ambedkar Jayanti', category: 'Tamil Nadu Festival', icon: '🥭', description: 'Beginning of the Tamil calendar year and Dr. Ambedkar Jayanti' },
  { date: '2026-05-01', name: 'May Day (Labour Day)', category: 'National Holiday', icon: '🛠️', description: 'International Workers Day honoring the labor movement' },
  { date: '2026-05-27', name: 'Bakrid (Id-ul-Zuha)', category: 'Religious Holiday', icon: '🐑', description: 'Feast of the Sacrifice observed by Muslim communities' },
  { date: '2026-06-26', name: 'Muharram', category: 'Religious Holiday', icon: '🕌', description: 'Islamic New Year period' },
  { date: '2026-08-15', name: 'Independence Day', category: 'National Holiday', icon: '🇮🇳', description: 'Celebration of Indian Independence (1947)' },
  { date: '2026-08-27', name: 'Milad-un-Nabi', category: 'Religious Holiday', icon: '🕊️', description: 'Birth anniversary of the Prophet Muhammad' },
  { date: '2026-09-04', name: 'Sri Krishna Jayanti (Gokulashtami)', category: 'Religious Holiday', icon: '🦚', description: 'Birth of Lord Krishna celebrated with joy' },
  { date: '2026-09-14', name: 'Vinayagar Chaturthi', category: 'Tamil Nadu Festival', icon: '🐘', description: 'Grand festival dedicated to Lord Ganesha' },
  { date: '2026-10-02', name: 'Mahatma Gandhi Jayanti', category: 'National Holiday', icon: '👓', description: 'Honors the Father of the Nation, Mahatma Gandhi' },
  { date: '2026-10-19', name: 'Ayudha Pooja / Saraswathi Pooja', category: 'Tamil Nadu Festival', icon: '📚', description: 'Blessing of tools, vehicles and knowledge in Tamil Nadu' },
  { date: '2026-10-20', name: 'Vijaya Dasami', category: 'Tamil Nadu Festival', icon: '🏹', description: 'Auspicious day for new ventures, learning and victory' },
  { date: '2026-11-08', name: 'Deepavali (Diwali)', category: 'Festival Holiday', icon: '🪔', description: 'Grand festival of lights celebrated with lamps, sweets and crackers' },
  { date: '2026-12-25', name: 'Christmas Day', category: 'Public Holiday', icon: '🎄', description: 'Joyous celebration of the birth of Jesus Christ' },

  // ── 2027 HOLIDAYS ──
  { date: '2027-01-01', name: "New Year's Day", category: 'Public Holiday', icon: '🎉', description: 'First day of the Gregorian year' },
  { date: '2027-01-14', name: 'Bhogi Festival', category: 'Tamil Nadu Festival', icon: '🔥', description: 'First day of Pongal celebrations' },
  { date: '2027-01-15', name: 'Pongal / Thai Pongal', category: 'Tamil Nadu Festival', icon: '🌾', description: 'Grand harvest festival of Tamil Nadu' },
  { date: '2027-01-16', name: 'Thiruvalluvar Day', category: 'Tamil Nadu Festival', icon: '📜', description: 'Honoring Thiruvalluvar' },
  { date: '2027-01-17', name: 'Uzhavar Thirunal / Kaanum Pongal', category: 'Tamil Nadu Festival', icon: '🌱', description: 'Farmers Day and community day in Tamil Nadu' },
  { date: '2027-01-22', name: 'Thaipusam', category: 'Tamil Nadu Festival', icon: '✨', description: 'Lord Murugan festival' },
  { date: '2027-01-26', name: 'Republic Day', category: 'National Holiday', icon: '🇮🇳', description: 'Republic Day of India' },
  { date: '2027-03-10', name: 'Ramzan (Id-ul-Fitr)', category: 'Religious Holiday', icon: '🌙', description: 'Eid festival' },
  { date: '2027-03-26', name: 'Good Friday', category: 'Public Holiday', icon: '✝️', description: 'Good Friday observance' },
  { date: '2027-04-14', name: 'Tamil New Year (Puthandu) & Ambedkar Jayanti', category: 'Tamil Nadu Festival', icon: '🥭', description: 'Tamil New Year' },
  { date: '2027-05-01', name: 'May Day (Labour Day)', category: 'National Holiday', icon: '🛠️', description: 'Labour Day' },
  { date: '2027-05-17', name: 'Bakrid (Id-ul-Zuha)', category: 'Religious Holiday', icon: '🐑', description: 'Bakrid celebration' },
  { date: '2027-06-16', name: 'Muharram', category: 'Religious Holiday', icon: '🕌', description: 'Muharram observance' },
  { date: '2027-08-15', name: 'Independence Day', category: 'National Holiday', icon: '🇮🇳', description: 'Independence Day of India' },
  { date: '2027-09-04', name: 'Vinayagar Chaturthi', category: 'Tamil Nadu Festival', icon: '🐘', description: 'Ganesh Chaturthi' },
  { date: '2027-10-02', name: 'Mahatma Gandhi Jayanti', category: 'National Holiday', icon: '👓', description: 'Gandhi Jayanti' },
  { date: '2027-10-09', name: 'Ayudha Pooja', category: 'Tamil Nadu Festival', icon: '📚', description: 'Ayudha Pooja' },
  { date: '2027-10-29', name: 'Deepavali (Diwali)', category: 'Festival Holiday', icon: '🪔', description: 'Diwali Festival of Lights' },
  { date: '2027-12-25', name: 'Christmas Day', category: 'Public Holiday', icon: '🎄', description: 'Christmas Day' },
];

/**
 * Check if a given date is a weekend (Saturday or Sunday)
 * Company policy: Sat & Sun are always weekly leaves
 */
export const isWeekend = (dateObj) => {
  const d = new Date(dateObj);
  const day = d.getDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

/**
 * Get holiday entry for a specific date (YYYY-MM-DD), including custom company holidays
 */
export const getHolidayForDate = (dateKey, customHolidays = []) => {
  const official = HOLIDAYS_DATABASE.find(h => h.date === dateKey) || null;
  const custom = customHolidays.find(h => h.date === dateKey);

  if (custom && official) {
    return { ...official, ...custom };
  }
  if (custom) return custom;
  return official;
};

/**
 * Check if a holiday creates a Long Weekend (3 or 4 continuous days off with Sat/Sun)
 */
export const getLongWeekendInfo = (dateKey) => {
  const d = new Date(dateKey + 'T00:00:00');
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
  if (day === 1) {
    return '🎉 3-Day Long Weekend! (Saturday to Monday)';
  }
  if (day === 5) {
    return '🎉 3-Day Long Weekend! (Friday to Sunday)';
  }
  if (day === 4) {
    return '🌴 Extended Weekend Opportunity (Take Friday off for 4-day weekend)';
  }
  if (day === 2) {
    return '🌴 Extended Weekend Opportunity (Take Monday off for 4-day weekend)';
  }
  return null;
};

