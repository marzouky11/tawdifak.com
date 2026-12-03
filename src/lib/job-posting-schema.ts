// Helpers for Google "JobPosting" structured data (Google for Jobs).
// Shared by the job, competition and immigration detail pages.

import type { ContractType, WorkType } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Google requires the FULL description (HTML allowed), not a 160-character excerpt.
 * Builds it from the ad's sections, each with a small heading.
 */
export function buildFullDescriptionHtml(
  sections: { title?: string; text?: string | null }[],
  fallback: string
): string {
  const html = sections
    .map(({ title, text }) => {
      const body = (text ?? '').trim();
      if (!body) return '';
      const heading = title ? `<h3>${escapeHtml(title)}</h3>` : '';
      // Lines starting with "- " or "* " are bullet points (same rule as the page itself).
      let html = '';
      let list: string[] = [];
      const flush = () => {
        if (list.length) html += `<ul>${list.map(item => `<li>${item}</li>`).join('')}</ul>`;
        list = [];
      };
      for (const raw of body.split(/\n+/)) {
        const line = raw.trim();
        if (!line) continue;
        if (/^[-*]\s/.test(line)) {
          list.push(escapeHtml(line.replace(/^[-*]\s*/, '')));
        } else {
          flush();
          html += `<p>${escapeHtml(line)}</p>`;
        }
      }
      flush();
      return heading + html;
    })
    .filter(Boolean)
    .join('');
  return html || `<p>${escapeHtml(fallback)}</p>`;
}

/** Only a real, parseable date becomes validThrough (never an invented expiry). */
export function validThroughFrom(dateText?: string | null): string | undefined {
  if (!dateText) return undefined;
  const match = String(dateText).match(/\d{4}-\d{2}-\d{2}/);
  if (!match) return undefined;
  const date = new Date(`${match[0]}T23:59:59Z`);
  return isNaN(date.getTime()) ? undefined : date.toISOString();
}

const COUNTRY_CODES: Record<string, string> = {
  'المغرب': 'MA', 'الجزائر': 'DZ', 'تونس': 'TN', 'مصر': 'EG', 'السعودية': 'SA',
  'المملكة العربية السعودية': 'SA', 'الإمارات': 'AE', 'الإمارات العربية المتحدة': 'AE',
  'قطر': 'QA', 'الكويت': 'KW', 'عمان': 'OM', 'سلطنة عمان': 'OM', 'البحرين': 'BH',
  'فرنسا': 'FR', 'إسبانيا': 'ES', 'اسبانيا': 'ES', 'إيطاليا': 'IT', 'ايطاليا': 'IT',
  'ألمانيا': 'DE', 'المانيا': 'DE', 'بلجيكا': 'BE', 'هولندا': 'NL', 'البرتغال': 'PT',
  'سويسرا': 'CH', 'النمسا': 'AT', 'بولندا': 'PL', 'كرواتيا': 'HR', 'اليونان': 'GR',
  'المملكة المتحدة': 'GB', 'بريطانيا': 'GB', 'إيرلندا': 'IE', 'ايرلندا': 'IE',
  'السويد': 'SE', 'النرويج': 'NO', 'الدنمارك': 'DK', 'فنلندا': 'FI', 'مالطا': 'MT',
  'كندا': 'CA', 'الولايات المتحدة': 'US', 'أمريكا': 'US', 'أستراليا': 'AU', 'استراليا': 'AU',
  'نيوزيلندا': 'NZ', 'اليابان': 'JP', 'كوريا الجنوبية': 'KR', 'روسيا': 'RU', 'تركيا': 'TR',
  'رومانيا': 'RO', 'بلغاريا': 'BG', 'التشيك': 'CZ', 'المجر': 'HU', 'هنغاريا': 'HU',
  'لوكسمبورغ': 'LU', 'سلوفينيا': 'SI', 'سلوفاكيا': 'SK', 'ليتوانيا': 'LT', 'لاتفيا': 'LV', 'إستونيا': 'EE',
};

/** Google prefers ISO 3166 country codes ("MA"), so known Arabic names are converted. */
export function countryCode(country?: string | null): string | undefined {
  const name = (country ?? '').trim();
  if (!name) return undefined;
  return COUNTRY_CODES[name] ?? name;
}

/** employmentType values understood by Google, from the ad's work type and contract type. */
export function employmentTypes(workType?: WorkType, contractType?: ContractType): string[] | undefined {
  const types = new Set<string>();
  if (workType === 'full_time') types.add('FULL_TIME');
  if (workType === 'part_time') types.add('PART_TIME');
  if (contractType === 'internship' || contractType === 'apprenticeship') types.add('INTERN');
  if (contractType === 'temporary' || contractType === 'seasonal' || contractType === 'fixed_term') types.add('TEMPORARY');
  if (contractType === 'project') types.add('CONTRACTOR');
  return types.size ? [...types] : undefined;
}

const CURRENCIES: [RegExp, string][] = [
  [/دولار\s*أسترالي|دولار\s*استرالي|AUD/i, 'AUD'],
  [/دولار\s*كندي|CAD/i, 'CAD'],
  [/درهم\s*إماراتي|درهم\s*اماراتي|AED/i, 'AED'],
  [/ريال\s*سعودي|SAR/i, 'SAR'],
  [/ريال\s*قطري|QAR/i, 'QAR'],
  [/جنيه\s*إسترليني|جنيه\s*استرليني|GBP|£/i, 'GBP'],
  [/فرنك\s*سويسري|CHF/i, 'CHF'],
  [/يورو|EUR|€/i, 'EUR'],
  [/دولار|USD|\$/i, 'USD'],
  [/درهم|MAD|DH/i, 'MAD'],
];

const UNITS: [RegExp, string][] = [
  [/ساعة|hour/i, 'HOUR'],
  [/يوم|يومياً|يوميا|day/i, 'DAY'],
  [/أسبوع|اسبوع|أسبوعياً|week/i, 'WEEK'],
  [/شهر|شهرياً|شهريا|month/i, 'MONTH'],
  [/سنة|سنوياً|سنويا|عام|year/i, 'YEAR'],
];

/**
 * Turns a short salary text such as «60 إلى 80 ألف دولار أسترالي سنوياً» or
 * «4000 درهم شهرياً» into Google's baseSalary. Returns undefined unless the
 * amount, currency and period are all clearly present (no guessing).
 */
export function parseBaseSalary(salary?: string | null) {
  const text = (salary ?? '').replace(/[٬,](?=\d{3})/g, '').replace(/(\d)\s(?=\d{3}\b)/g, '$1').trim();
  if (!text) return undefined;

  const currency = CURRENCIES.find(([re]) => re.test(text))?.[1];
  const unitText = UNITS.find(([re]) => re.test(text))?.[1];
  if (!currency || !unitText) return undefined;

  const numbers = (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => Number(n.replace(',', '.')));
  if (numbers.length === 0 || numbers.length > 2) return undefined;
  const multiplier = /مليون/.test(text) ? 1_000_000 : /ألف|الف|آلاف|k\b/i.test(text) ? 1_000 : 1;
  const values = numbers.map(n => (n < 1000 && multiplier > 1 ? n * multiplier : n));
  if (values.some(v => !Number.isFinite(v) || v <= 0)) return undefined;

  const value =
    values.length === 2
      ? { '@type': 'QuantitativeValue' as const, minValue: Math.min(...values), maxValue: Math.max(...values), unitText }
      : { '@type': 'QuantitativeValue' as const, value: values[0], unitText };

  return { '@type': 'MonetaryAmount' as const, currency, value };
}

/* ---------- Moroccan region (addressRegion) from the city ---------- */

const MA_REGIONS: Record<string, string[]> = {
  'طنجة تطوان الحسيمة': ['طنجة', 'تطوان', 'الحسيمة', 'العرائش', 'القصر الكبير', 'أصيلة', 'شفشاون', 'وزان', 'الفنيدق', 'المضيق', 'مرتيل', 'tanger', 'tangier', 'tetouan', 'al hoceima', 'larache', 'ksar el kebir', 'asilah', 'chefchaouen', 'ouazzane', 'fnideq', 'mdiq', 'martil'],
  'الشرق': ['وجدة', 'الناظور', 'بركان', 'تاوريرت', 'جرادة', 'فجيج', 'بوعرفة', 'الدريوش', 'جرسيف', 'السعيدية', 'زايو', 'oujda', 'nador', 'berkane', 'taourirt', 'jerada', 'figuig', 'driouch', 'guercif', 'saidia'],
  'فاس مكناس': ['فاس', 'مكناس', 'تازة', 'إفران', 'الحاجب', 'صفرو', 'بولمان', 'ميسور', 'تاونات', 'مولاي يعقوب', 'أزرو', 'fes', 'fez', 'meknes', 'taza', 'ifrane', 'el hajeb', 'sefrou', 'boulemane', 'missour', 'taounate', 'azrou'],
  'الرباط سلا القنيطرة': ['الرباط', 'سلا', 'القنيطرة', 'تمارة', 'الصخيرات', 'الخميسات', 'سيدي قاسم', 'سيدي سليمان', 'سيدي يحيى الغرب', 'سوق الأربعاء', 'rabat', 'sale', 'kenitra', 'temara', 'skhirat', 'khemisset', 'sidi kacem', 'sidi slimane'],
  'بني ملال خنيفرة': ['بني ملال', 'خنيفرة', 'خريبكة', 'الفقيه بن صالح', 'أزيلال', 'قصبة تادلة', 'وادي زم', 'beni mellal', 'khenifra', 'khouribga', 'fquih ben salah', 'azilal', 'kasba tadla', 'oued zem'],
  'الدار البيضاء سطات': ['الدار البيضاء', 'المحمدية', 'الجديدة', 'سطات', 'برشيد', 'النواصر', 'مديونة', 'بنسليمان', 'بن سليمان', 'سيدي بنور', 'بوسكورة', 'casablanca', 'mohammedia', 'el jadida', 'settat', 'berrechid', 'nouaceur', 'mediouna', 'benslimane', 'sidi bennour', 'bouskoura'],
  'مراكش آسفي': ['مراكش', 'آسفي', 'اسفي', 'الصويرة', 'قلعة السراغنة', 'شيشاوة', 'الحوز', 'الرحامنة', 'ابن جرير', 'بن جرير', 'اليوسفية', 'marrakech', 'marrakesh', 'safi', 'essaouira', 'kelaa des sraghna', 'chichaoua', 'al haouz', 'ben guerir', 'youssoufia'],
  'درعة تافيلالت': ['الراشيدية', 'ورزازات', 'زاكورة', 'تنغير', 'ميدلت', 'أرفود', 'الريصاني', 'errachidia', 'ouarzazate', 'zagora', 'tinghir', 'midelt', 'erfoud', 'rissani'],
  'سوس ماسة': ['أكادير', 'اكادير', 'إنزكان', 'انزكان', 'أيت ملول', 'تارودانت', 'تزنيت', 'طاطا', 'اشتوكة أيت باها', 'بيوكرى', 'الدشيرة', 'agadir', 'inezgane', 'ait melloul', 'taroudant', 'tiznit', 'tata', 'biougra', 'dcheira'],
  'كلميم واد نون': ['كلميم', 'طانطان', 'سيدي إفني', 'أسا الزاك', 'أسا', 'guelmim', 'tan-tan', 'tan tan', 'sidi ifni', 'assa zag'],
  'العيون الساقية الحمراء': ['العيون', 'بوجدور', 'طرفاية', 'السمارة', 'المرسى', 'laayoune', 'boujdour', 'tarfaya', 'smara', 'el marsa'],
  'الداخلة وادي الذهب': ['الداخلة', 'أوسرد', 'dakhla', 'aousserd'],
};

function normalizePlace(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')          // accents (Latin)
    .replace(/[ً-ْ]/g, '')                            // Arabic diacritics
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
}

const CITY_TO_REGION = new Map<string, string>();
for (const [region, cities] of Object.entries(MA_REGIONS)) {
  for (const c of cities) CITY_TO_REGION.set(normalizePlace(c), region);
}

/** Region of a Moroccan city, only when the city is known (never guessed). */
export function moroccanRegion(city?: string | null, country?: string | null): string | undefined {
  if (!city || countryCode(country) !== 'MA') return undefined;
  const full = normalizePlace(city);
  if (CITY_TO_REGION.has(full)) return CITY_TO_REGION.get(full);
  for (const part of city.split(/[،,/|]| - /)) {
    const hit = CITY_TO_REGION.get(normalizePlace(part));
    if (hit) return hit;
  }
  return undefined;
}
