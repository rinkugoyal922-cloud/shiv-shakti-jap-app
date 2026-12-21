import { AppState, JaapReminder, MalaMeta, MalaType, Mantra, ThemeId } from '../types';
import { DEFAULT_ALARM_TONE_ID } from './alarmTones';

export const STORAGE_KEY = 'japguru_app_state_v1';

export const APP_NAME_HI = 'शिव शक्ति जप';
export const APP_NAME_FULL = 'शिव शक्ति जप (Shiv Shakti Jap)';
export const SUPPORT_EMAIL = 'rinkugoyal922@gmail.com';
export const SUPPORT_PHONE = '9802844309';

export const PRESET_TARGETS = [11, 21, 27, 54, 108, 1008];

export const DEFAULT_REMINDERS: JaapReminder[] = [
  {
    id: 'rem-morning-1',
    time: '06:30',
    label: 'ब्रह्म मुहूर्त / प्रातःकालीन मंत्र जाप',
    enabled: false,
    repeatMode: 'days',
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    vibrate: true,
    snoozeMinutes: 5,
    toneId: DEFAULT_ALARM_TONE_ID,
  },
  {
    id: 'rem-evening-1',
    time: '19:00',
    label: 'संध्या आरती व ध्यान',
    enabled: false,
    repeatMode: 'days',
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    vibrate: true,
    snoozeMinutes: 5,
    toneId: 'tone-14-temple-bells-shankh',
  },
];

export const ALL_MALA_TYPES: MalaType[] = [
  'rudraksha',
  'tulsi',
  'moti',
  'peepal',
  'belpatra',
  'shamipatra',
  'neempatra',
  'badpatra',
  'tulsipatra',
  'amlapatra',
  'gulab',
  'genda',
  'kamalgatta',
  'laung',
  'elaichi',
  'supari',
  'sphatik',
  'lalchandan',
  'moonga',
  'kalihakik',
  'haldi',
  'vaijayanti',
  'navratna',
  'parad',
];

export function isValidMalaType(value: unknown): value is MalaType {
  return typeof value === 'string' && (ALL_MALA_TYPES as string[]).includes(value);
}

/**
 * Returns all malas with pinned favorites placed at the very top (in pinned order),
 * followed by all remaining malas in their exact original order.
 */
export function getOrderedMalaTypes(pinnedMalas: MalaType[] = []): MalaType[] {
  const validPinned: MalaType[] = [];
  for (const id of pinnedMalas) {
    if (isValidMalaType(id) && !validPinned.includes(id)) {
      validPinned.push(id);
    }
  }
  const rest = ALL_MALA_TYPES.filter((id) => !validPinned.includes(id));
  return [...validPinned, ...rest];
}

export const MALA_CATALOG: Record<MalaType, MalaMeta> = {
  tulsi: {
    id: 'tulsi',
    nameHi: 'तुलसी की माला',
    nameEn: 'Tulsi Mala',
    subtitleHi: 'पवित्र वृंदावन तुलसी काष्ठ — मन की शांति और विष्णु-कृष्ण भक्ति के लिए श्रेष्ठ',
    deityHi: 'श्री कृष्ण, श्री राम एवं श्री विष्णु जाप हेतु',
    imageUrl: '/src/assets/images/tulsi_bead_1795097840861.jpg',
    imageZoom: 1.38,
    fallbackGradient: 'radial-gradient(circle at 32% 28%, #d99b52 0%, #9c5b20 55%, #5c310d 100%)',
    beadShadow: '0 10px 22px -4px rgba(92, 49, 13, 0.45)',
    ringColor: '#b56c26',
  },
  rudraksha: {
    id: 'rudraksha',
    nameHi: 'रुद्राक्ष की माला',
    nameEn: 'Rudraksha Mala',
    subtitleHi: 'प्राकृतिक पंचमुखी रुद्राक्ष — महादेव की कृपा, एकाग्रता और आध्यात्मिक ऊर्जा हेतु',
    deityHi: 'भगवान शिव, शक्ति एवं महामृत्युंजय जाप हेतु',
    imageUrl: '/src/assets/images/rudraksha_bead_1795097813877.jpg',
    imageZoom: 1.44,
    fallbackGradient: 'radial-gradient(circle at 32% 28%, #9e4b2c 0%, #5c2311 60%, #2e0f06 100%)',
    beadShadow: '0 10px 24px -4px rgba(66, 22, 9, 0.55)',
    ringColor: '#7d331a',
  },
  moti: {
    id: 'moti',
    nameHi: 'मोती की माला',
    nameEn: 'Pearl (Moti) Mala',
    subtitleHi: 'शुद्ध श्वेत मोती — चंद्र शांति, शीतलता, ध्यान और देवी आराधना के लिए उत्तम',
    deityHi: 'माँ सरस्वती, माँ लक्ष्मी एवं शांति ध्यान हेतु',
    imageUrl: '/src/assets/images/moti_pearl_bead_1795097804763.jpg',
    imageZoom: 1.5,
    fallbackGradient: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #ece4d8 55%, #bfb2a0 100%)',
    beadShadow: '0 10px 22px -4px rgba(85, 72, 56, 0.35)',
    ringColor: '#c7b8a3',
  },
  peepal: {
    id: 'peepal',
    nameHi: 'पीपल माला',
    nameEn: 'Peepal Mala',
    subtitleHi: 'पवित्र अश्वत्थ (पीपल) पत्र व काष्ठ — श्री विष्णु, शनि शांति और पितृ कृपा हेतु',
    deityHi: 'श्री विष्णु, शनि देव एवं त्रिदेव साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #68b44c 0%, #2e6e24 58%, #153c11 100%)',
    beadShadow: '0 10px 22px -4px rgba(24, 72, 20, 0.48)',
    ringColor: '#3f8a2f',
  },
  belpatra: {
    id: 'belpatra',
    nameHi: 'बेलपत्र माला',
    nameEn: 'Belpatra Mala',
    subtitleHi: 'पवित्र त्रिदल बेलपत्र — भगवान भोलेनाथ को अत्यंत प्रिय और शीघ्र फलदायी',
    deityHi: 'भगवान शिव, महामृत्युंजय एवं सावन साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 25%, #55a638 0%, #25641b 58%, #10350d 100%)',
    beadShadow: '0 10px 22px -4px rgba(18, 66, 15, 0.5)',
    ringColor: '#2d7a22',
  },
  shamipatra: {
    id: 'shamipatra',
    nameHi: 'शमीपत्र माला',
    nameEn: 'Shamipatra Mala',
    subtitleHi: 'पवित्र शमी पत्र — विजय, साहस, शिव-गणेश व शनि कृपा के लिए अत्यंत शुभ',
    deityHi: 'भगवान शिव, श्री गणेश एवं शनि देव जाप हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #7da657 0%, #446628 58%, #1f3311 100%)',
    beadShadow: '0 10px 22px -4px rgba(42, 64, 24, 0.48)',
    ringColor: '#587d34',
  },
  neempatra: {
    id: 'neempatra',
    nameHi: 'नीमपत्र माला',
    nameEn: 'Neempatra Mala',
    subtitleHi: 'औषधीय पवित्र नीम पत्र — आरोग्य, शुद्धि और माँ शीतला-दुर्गा साधना हेतु',
    deityHi: 'माँ शीतला, माँ दुर्गा एवं आरोग्य ध्यान हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 26%, #4aa14b 0%, #1d6926 58%, #0c3614 100%)',
    beadShadow: '0 10px 22px -4px rgba(15, 68, 26, 0.48)',
    ringColor: '#267d30',
  },
  badpatra: {
    id: 'badpatra',
    nameHi: 'बड़पत्र माला',
    nameEn: 'Badpatra (Banyan) Mala',
    subtitleHi: 'पवित्र वटवृक्ष (बड़) पत्र — दीर्घायु, अखंड सौभाग्य और स्थिर ध्यान हेतु',
    deityHi: 'वट सावित्री, ब्रह्मा-विष्णु-महेश व दीर्घायु साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #3f8a4b 0%, #1a5426 58%, #0b2b12 100%)',
    beadShadow: '0 10px 22px -4px rgba(14, 54, 24, 0.5)',
    ringColor: '#246b33',
  },
  tulsipatra: {
    id: 'tulsipatra',
    nameHi: 'तुलसीपत्र माला',
    nameEn: 'Tulsipatra Mala',
    subtitleHi: 'ताज़ा सुगंधित तुलसी दल — श्री हरि विष्णु, श्री राम व श्री कृष्ण की असीम भक्ति',
    deityHi: 'श्री कृष्ण, श्री राम, राधा रानी एवं श्री विष्णु हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #5fb55b 0%, #2a6e38 56%, #1c322b 100%)',
    beadShadow: '0 10px 22px -4px rgba(26, 72, 42, 0.48)',
    ringColor: '#358547',
  },
  amlapatra: {
    id: 'amlapatra',
    nameHi: 'आंवलापत्र माला',
    nameEn: 'Amlapatra Mala',
    subtitleHi: 'पवित्र आंवला पत्र — अक्षय पुण्य, लक्ष्मी-नारायण कृपा और पवित्रता हेतु',
    deityHi: 'श्री हरि विष्णु, माँ लक्ष्मी एवं अक्षय नवमी साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 25%, #9fd156 0%, #588f27 58%, #284c10 100%)',
    beadShadow: '0 10px 22px -4px rgba(56, 98, 22, 0.45)',
    ringColor: '#6da832',
  },
  gulab: {
    id: 'gulab',
    nameHi: 'गुलाब की माला',
    nameEn: 'Rose (Gulab) Mala',
    subtitleHi: 'ताज़ी सुगंधित गुलाब पंखुड़ियाँ — प्रेम, भक्ति, माँ लक्ष्मी और श्री राधा-कृष्ण अर्पण हेतु',
    deityHi: 'माँ लक्ष्मी, माँ दुर्गा एवं श्री राधा-कृष्ण भक्ति हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #ff7b9c 0%, #cf1f4e 55%, #6e0823 100%)',
    beadShadow: '0 10px 24px -4px rgba(148, 18, 52, 0.5)',
    ringColor: '#d92657',
  },
  genda: {
    id: 'genda',
    nameHi: 'गेंदे की माला',
    nameEn: 'Marigold (Genda) Mala',
    subtitleHi: 'ताज़े सुनहरे-केसरिया गेंदे के फूल — मंगल, उत्साह, हनुमान जी व श्री गणेश वंदना हेतु',
    deityHi: 'श्री गणेश, श्री हनुमान जी एवं समस्त देव पूजन हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 25%, #ffda44 0%, #f58216 55%, #b33b00 100%)',
    beadShadow: '0 10px 24px -4px rgba(196, 82, 8, 0.5)',
    ringColor: '#f58216',
  },
  kamalgatta: {
    id: 'kamalgatta',
    nameHi: 'कमलगट्टा माला',
    nameEn: 'Kamalgatta Mala',
    subtitleHi: 'प्राकृतिक काले-भूरे कमल बीज — माँ महालक्ष्मी सिद्धि, समृद्धि और वैभव प्राप्ति हेतु',
    deityHi: 'माँ महालक्ष्मी, श्री सूक्त एवं धन-समृद्धि साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #5e4437 0%, #2a1913 55%, #0e0705 100%)',
    beadShadow: '0 10px 24px -4px rgba(18, 9, 6, 0.62)',
    ringColor: '#452c22',
  },
  laung: {
    id: 'laung',
    nameHi: 'लौंग की माला',
    nameEn: 'Clove (Laung) Mala',
    subtitleHi: 'सुगंधित साबुत लौंग माला — शक्ति उपासना, माँ काली-दुर्गा व नकारात्मकता निवारण हेतु',
    deityHi: 'माँ काली, माँ दुर्गा एवं श्री हनुमान जी साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #7d4a2d 0%, #442111 58%, #1d0c05 100%)',
    beadShadow: '0 10px 24px -4px rgba(46, 20, 9, 0.58)',
    ringColor: '#5c2e18',
  },
  elaichi: {
    id: 'elaichi',
    nameHi: 'इलायची की माला',
    nameEn: 'Cardamom (Elaichi) Mala',
    subtitleHi: 'सुगंधित हरी इलायची माला — मधुर वाणी, शुक्र शांति, श्री कृष्ण व देवी कृपा हेतु',
    deityHi: 'माँ लक्ष्मी, श्री कृष्ण एवं मधुर साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 26%, #c6dc91 0%, #7f9f4c 56%, #455c22 100%)',
    beadShadow: '0 10px 22px -4px rgba(72, 94, 34, 0.45)',
    ringColor: '#8ba856',
  },
  supari: {
    id: 'supari',
    nameHi: 'सुपारी की माला',
    nameEn: 'Betel Nut (Supari) Mala',
    subtitleHi: 'प्राकृतिक साबुत सुपारी मनके — श्री गणेश, गौरी-गणेश पूजन और मंगल संकल्प सिद्धि हेतु',
    deityHi: 'श्री गणेश, माँ गौरी एवं संकल्प सिद्धि साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 32% 26%, #c28558 0%, #7c4727 56%, #3f1f0e 100%)',
    beadShadow: '0 10px 24px -4px rgba(72, 36, 16, 0.54)',
    ringColor: '#8c5330',
  },
  sphatik: {
    id: 'sphatik',
    nameHi: 'स्फटिक माला',
    nameEn: 'Sphatik (Crystal) Mala',
    subtitleHi: 'शुद्ध पारदर्शी चमकदार स्फटिक मणि — मन की शीतलता, एकाग्रता, माँ लक्ष्मी व सरस्वती कृपा हेतु',
    deityHi: 'माँ लक्ष्मी, माँ सरस्वती एवं शांत ध्यान हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #ffffff 0%, #e4f4ff 48%, #a9cce3 82%, #7fa3bd 100%)',
    beadShadow: '0 10px 24px -4px rgba(96, 148, 186, 0.42)',
    ringColor: '#9ecae6',
  },
  lalchandan: {
    id: 'lalchandan',
    nameHi: 'लाल चंदन माला',
    nameEn: 'Lal Chandan (Red Sandalwood) Mala',
    subtitleHi: 'सुगंधित रक्त चंदन काष्ठ — माँ दुर्गा, श्री गणेश, हनुमान जी और तेजस्वी ऊर्जा हेतु',
    deityHi: 'माँ दुर्गा, श्री गणेश एवं श्री हनुमान जी साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 25%, #b84231 0%, #781d15 56%, #3b0a07 100%)',
    beadShadow: '0 10px 24px -4px rgba(92, 20, 14, 0.56)',
    ringColor: '#8f271d',
  },
  moonga: {
    id: 'moonga',
    nameHi: 'मूंगा माला',
    nameEn: 'Moonga (Red Coral) Mala',
    subtitleHi: 'चमकदार प्राकृतिक लाल मूंगा — साहस, आत्मबल, मंगल ग्रह शांति और श्री हनुमान भक्ति हेतु',
    deityHi: 'श्री हनुमान जी, माँ दुर्गा एवं मंगल शांति हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #ff8261 0%, #e03d22 54%, #8a1608 100%)',
    beadShadow: '0 10px 24px -4px rgba(176, 38, 16, 0.52)',
    ringColor: '#e6492d',
  },
  kalihakik: {
    id: 'kalihakik',
    nameHi: 'काली हकीक माला',
    nameEn: 'Kali Hakik (Black Agate) Mala',
    subtitleHi: 'चमकदार काली हकीक रत्न माला — रक्षा कवच, शनि-राहु शांति और माँ काली-भैरव साधना हेतु',
    deityHi: 'माँ काली, काल भैरव एवं शनि शांति साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 28% 22%, #595e66 0%, #1d2026 44%, #08090c 85%, #000000 100%)',
    beadShadow: '0 10px 26px -4px rgba(5, 7, 12, 0.68)',
    ringColor: '#2e333d',
  },
  haldi: {
    id: 'haldi',
    nameHi: 'हल्दी माला',
    nameEn: 'Haldi (Turmeric) Mala',
    subtitleHi: 'पवित्र सुनहरी हल्दी गाँठ माला — बृहस्पति (गुरु) बल, माँ बगलामुखी और श्री गणेश कृपा हेतु',
    deityHi: 'माँ बगलामुखी, श्री गणेश एवं बृहस्पति साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #ffe054 0%, #dfa010 56%, #8f5800 100%)',
    beadShadow: '0 10px 24px -4px rgba(168, 108, 4, 0.48)',
    ringColor: '#e0a214',
  },
  vaijayanti: {
    id: 'vaijayanti',
    nameHi: 'वैजयंती माला',
    nameEn: 'Vaijayanti Mala',
    subtitleHi: 'प्राकृतिक वैजयंती के बीज — श्री विष्णु, श्री कृष्ण भक्ति, विजय और आकर्षण हेतु',
    deityHi: 'श्री विष्णु, श्री कृष्ण एवं विजय सिद्धि हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #fbfcfd 0%, #dde2e8 54%, #9aa4b0 100%)',
    beadShadow: '0 10px 22px -4px rgba(84, 96, 110, 0.4)',
    ringColor: '#aeb7c2',
  },
  navratna: {
    id: 'navratna',
    nameHi: 'नवरत्न माला',
    nameEn: 'Navratna Mala',
    subtitleHi: 'नौ पवित्र रत्न — नवग्रह शांति, सौभाग्य और जीवन संतुलन हेतु',
    deityHi: 'नवग्रह शांति, सौभाग्य एवं संपूर्ण कल्याण हेतु',
    fallbackGradient: 'radial-gradient(circle at 30% 24%, #ffe082 0%, #c62828 45%, #1e3a8a 100%)',
    beadShadow: '0 10px 24px -4px rgba(130, 56, 28, 0.48)',
    ringColor: '#d4a017',
  },
  parad: {
    id: 'parad',
    nameHi: 'पारद माला',
    nameEn: 'Parad Mala',
    subtitleHi: 'शुद्ध शोधित पारद — भगवान शिव कृपा, ध्यान साधना और आध्यात्मिक ऊर्जा हेतु',
    deityHi: 'भगवान शिव, महामृत्युंजय एवं उच्च ध्यान साधना हेतु',
    fallbackGradient: 'radial-gradient(circle at 28% 22%, #ffffff 0%, #d4dae2 38%, #7b8491 74%, #383e47 100%)',
    beadShadow: '0 10px 24px -4px rgba(42, 48, 58, 0.56)',
    ringColor: '#8e98a6',
  },
};

export const DEFAULT_MANTRAS: Mantra[] = [
  {
    id: 'm-om-namah-shivaya',
    title: 'ॐ नमः शिवाय',
    chantText: 'ॐ नमः शिवाय',
    matchKeywords: ['नमः', 'शिवाय', 'नम', 'शिवा', 'shiva', 'shivay'],
    isFavourite: true,
  },
  {
    id: 'm-radhe-radhe',
    title: 'राधे राधे',
    chantText: 'राधे राधे',
    matchKeywords: ['राधे', 'radhe', 'radha'],
    isFavourite: true,
  },
  {
    id: 'm-ram-ram',
    title: 'राम-राम',
    chantText: 'राम-राम',
    matchKeywords: ['राम', 'ram'],
    isFavourite: true,
  },
  {
    id: 'm-hare-krishna',
    title: 'हरे कृष्ण महामंत्र',
    chantText: 'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे, हरे राम हरे राम राम राम हरे हरे',
    matchKeywords: ['कृष्ण', 'राम', 'हरे', 'krishna', 'hare'],
    isFavourite: false,
  },
  {
    id: 'm-gayatri',
    title: 'गायत्री मंत्र',
    chantText: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्',
    matchKeywords: ['भूर्भुव', 'सवितु', 'धीमहि', 'प्रचोदयात्', 'प्रचोदयात', 'gayatri'],
    isFavourite: false,
  },
  {
    id: 'm-kalikayai',
    title: 'ॐ क्रीं कालिकायै नमः',
    chantText: 'ॐ क्रीं कालिकायै नमः',
    matchKeywords: ['क्रीं', 'कालिकायै', 'कालिका', 'नमः', 'kalika'],
    isFavourite: false,
  },
  {
    id: 'm-chintamani-ganpataye',
    title: 'ॐ चिंतामणि गणपतये नमः',
    chantText: 'ॐ चिंतामणि गणपतये नमः',
    matchKeywords: ['चिंतामणि', 'गणपतये', 'गणपति', 'नमः', 'ganpataye'],
    isFavourite: false,
  },
  {
    id: 'm-yogamaye',
    title: 'ॐ योगमाये दिव्यदृष्टिमयि प्रसन्ने सिद्धिं देहि',
    chantText: 'ॐ योगमाये दिव्यदृष्टिमयि प्रसन्ने सिद्धिं देहि',
    matchKeywords: ['योगमाये', 'दिव्यदृष्टि', 'प्रसन्ने', 'सिद्धिं', 'देहि'],
    isFavourite: false,
  },
  {
    id: 'm-shiv-shakti',
    title: 'शिव शक्ति नमः शिवाय',
    chantText: 'शिव शक्ति नमः शिवाय',
    matchKeywords: ['शिव', 'शक्ति', 'शिवाय', 'नमः', 'shakti'],
    isFavourite: false,
  },
];

export const THEME_OPTIONS: {
  id: ThemeId;
  nameHi: string;
  nameEn: string;
  descHi: string;
  previewBg: string;
  previewAccent: string;
  previewBorder: string;
}[] = [
  {
    id: 'saffron',
    nameHi: 'पारंपरिक केसरिया थीम',
    nameEn: 'Traditional Saffron',
    descHi: 'भक्तिमय केसरिया, क्रीम और सुनहरा रूप',
    previewBg: '#fdfaf5',
    previewAccent: '#e66a2c',
    previewBorder: '#d9be9f',
  },
  {
    id: 'aqua',
    nameHi: 'एक्वा नाइट थीम',
    nameEn: 'Aqua Night',
    descHi: 'गहरा नीला आकाश और चमकदार एक्वा रूप',
    previewBg: '#07202e',
    previewAccent: '#22e5f6',
    previewBorder: '#22e5f6',
  },
  {
    id: 'light',
    nameHi: 'लाइट थीम',
    nameEn: 'Light Theme',
    descHi: 'साफ़, उज्ज्वल और शांत श्वेत रूप',
    previewBg: '#ffffff',
    previewAccent: '#c95d1e',
    previewBorder: '#e5e0d8',
  },
  {
    id: 'dark',
    nameHi: 'डार्क थीम',
    nameEn: 'Dark Theme',
    descHi: 'रात्रि ध्यान के लिए आंखों को सुकून देने वाला रूप',
    previewBg: '#13110f',
    previewAccent: '#ef8334',
    previewBorder: '#524438',
  },
];

export const DEFAULT_USER_NAME = 'योगेश कुमार गोयल';
export const DEFAULT_USER_CITY = 'नई दिल्ली';

export function createInitialState(): AppState {
  return {
    profile: {
      name: DEFAULT_USER_NAME,
      city: DEFAULT_USER_CITY,
      onboarded: true,
    },
    mantras: DEFAULT_MANTRAS,
    selectedMantraId: DEFAULT_MANTRAS[0].id,
    selectedMala: 'tulsi',
    pinnedMalas: [],
    targetCount: 108,
    currentCount: 0,
    activeHistoryId: null,
    totalJaap: 0,
    totalMalas: 0,
    totalMerit: 0,
    dailyActivity: {},
    mantraDailyCounts: {},
    history: [],
    reminders: DEFAULT_REMINDERS,
    customAlarmTones: [],
    settings: {
      theme: 'saffron',
      soundEnabled: false,
      omSoundEnabled: true,
      clickSound: 'bell',
      vibrationEnabled: true,
      language: 'hi',
      voiceVolume: 0.9,
      voiceRate: 0.85,
      repeatEnabled: false,
      speakOnManualTap: false,
      manualMicEnabled: false,
    },
    shareBonusCount: 0,
    muteDefaultApplied: true,
    cleanStatsResetV1: true,
  };
}
