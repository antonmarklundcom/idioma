import type { Locale } from '@/lib/i18n';

/**
 * Topic slugs ('asking-directions') in the learner's own language. The slug is the
 * filter key in the URL and is English by construction, so a Swedish or Spanish
 * interface needs its own words for it. tests/topicLabels.test.ts fails when a lesson
 * file uses a topic its own learners would see in English.
 */
const SV: Record<string, string> = {
  'first-encounters': 'Första mötet',
  clarification: 'När du inte förstår',
  'numbers-and-prices': 'Siffror och priser',
  'ordering-street-food': 'Köpa mat på gatan',
  'drinking-terere': 'Dricka tereré',
  'asking-directions': 'Fråga om vägen',
  'taking-the-bus': 'Ta bussen',
  'shopping-supermarket': 'Handla mat',
  'basic-health': 'När du mår dåligt',
  'daily-routine': 'Vardagen',
  'scheduling-social-meetups': 'Bestämma träff',
  'weather-and-clothing': 'Väder och kläder',
  'banking-and-money-exchange': 'Växla pengar',
  'riding-the-colectivo': 'Åka lokalbuss',
  'shopping-at-the-despensa': 'I kvartersbutiken',
  'day-trips-and-excursions': 'Utflykter',
  'dining-at-a-restaurant': 'På restaurang',
  'being-a-houseguest': 'Bo hos någon',
  'visiting-the-pharmacy': 'På apoteket',
  'daily-routine-and-siesta': 'Vardag och siesta',
  'buying-a-sim-card-and-data': 'SIM-kort och surf',
  'inviting-friends-and-socializing': 'Bjuda hem vänner',
  'navigating-the-city-and-taxis': 'Taxi och vägen fram',
  'buying-gifts-and-souvenirs': 'Presenter att ta med hem',
  'talking-about-sweden': 'Berätta om Sverige',
  'long-distance-bus-to-encarnacion': 'Långfärdsbuss',
  'visiting-the-jesuit-missions': 'Besök vid ruinerna',
  'crossing-to-argentina': 'Över gränsen till Argentina',
  'hosting-a-traditional-asado': 'Bjuda på grillmiddag',
  'medical-consultations-and-symptoms': 'Hos läkaren',
  'prescription-medicine-from-home': 'Medicin hemifrån',
  'talking-with-grandchildren': 'Prata med barnbarnen',
  'road-trips-and-rural-travel': 'Bilresa på landet',
  'bargaining-and-volume-purchases': 'Pruta på marknaden',
  'home-security-and-locksmiths': 'Nycklar och lås',
  'coordinating-community-favors': 'Hjälpas åt',
};

const ES: Record<string, string> = {
  'first-encounters': 'Primeros encuentros',
  clarification: 'Cuando no entendés',
  'numbers-prices-money': 'Números, precios y plata',
  'ordering-food-and-coffee': 'Pedir comida y café',
  'small-talk-basics': 'Charla cotidiana',
  'asking-directions': 'Preguntar cómo llegar',
  'public-transport-and-rideshare': 'Transporte y viajes por app',
  'shopping-and-checkout': 'Compras y caja',
  'basic-health': 'Salud: lo básico',
  'daily-routine': 'Rutina diaria',
  'family-and-people': 'Familia y personas',
  'making-plans': 'Hacer planes',
  'past-events-weekend': 'El fin de semana pasado',
  'housing-and-roommates': 'Vivienda y compañeros de casa',
  'restaurant-full-service': 'En el restaurante',
  'pharmacy-and-symptoms': 'Farmacia y síntomas',
  'childhood-and-used-to': 'La infancia',
  'phone-and-messaging': 'Teléfono y mensajes',
  'feelings-and-small-problems': 'Sentimientos y pequeños problemas',
  'banking-and-bills': 'Banco y cuentas',
  'work-basics': 'Trabajo: lo básico',
  'appointments-and-services': 'Turnos y servicios',
  'clothes-and-sizes': 'Ropa y talles',
  'telling-a-story': 'Contar una historia',
};

/**
 * Sentence case, not Title Case: "Banking and bills" reads like a topic, "Banking And
 * Bills" reads like a spreadsheet column.
 */
export function formatTopic(topic: string, locale: Locale = 'en'): string {
  const known = locale === 'sv' ? SV[topic] : locale === 'es' ? ES[topic] : undefined;
  if (known) return known;
  const words = topic.replace(/[-_]+/g, ' ').trim();
  if (words.length === 0) return topic;
  return words.charAt(0).toUpperCase() + words.slice(1);
}
