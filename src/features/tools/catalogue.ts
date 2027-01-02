import type { IconName } from '../../components';
import type { TranslationKey } from '../../i18n';
import type { CalculatorId } from '../../types/calculators';

/**
 * The single catalogue of the Tools screen. Its order is the display order.
 * IDs are stable: later features (detail pages, feedback) refer to them.
 * Names and descriptions are translation keys; keywords are only searched.
 */

export const TOOL_CATEGORY_IDS = [
  'date',
  'interest',
  'land',
  'general',
  'management',
  'freePlay',
] as const;
export type ToolCategoryId = (typeof TOOL_CATEGORY_IDS)[number];

export type ToolId =
  | 'dateConverter'
  | 'dateDifference'
  | 'ageCalculator'
  | 'simpleInterest'
  | 'compoundInterest'
  | 'emiCalculator'
  | 'landUnitConverter'
  | 'landValuation'
  | 'boundaryCalculator'
  | 'simpleCalculator'
  | 'weightConverter'
  | 'lengthConverter'
  | 'volumeConverter'
  | 'temperatureConverter'
  | 'traditionalMeasurements'
  | 'loanManager'
  | 'shareManager'
  | 'groupSaving'
  | 'quiz'
  | 'ticTacToe'
  | 'ludo';

export interface ToolCategory {
  id: ToolCategoryId;
  nameKey: TranslationKey;
}

interface ToolBase {
  id: ToolId;
  categoryId: ToolCategoryId;
  nameKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: IconName;
  keywords: { en: readonly string[]; np: readonly string[] };
}

/** A tool is `available` only with a working screen to open. */
export type Tool = ToolBase &
  (
    | {
        availability: 'available';
        /** The existing calculators that implement the tool, default first. */
        calculators: readonly CalculatorId[];
      }
    | { availability: 'comingSoon'; calculators?: undefined }
  );

export const TOOL_CATEGORIES: readonly ToolCategory[] = [
  { id: 'date', nameKey: 'tools.category.date' },
  { id: 'interest', nameKey: 'tools.category.interest' },
  { id: 'land', nameKey: 'tools.category.land' },
  { id: 'general', nameKey: 'tools.category.general' },
  { id: 'management', nameKey: 'tools.category.management' },
  { id: 'freePlay', nameKey: 'tools.category.freePlay' },
];

export const TOOLS: readonly Tool[] = [
  {
    id: 'dateConverter',
    categoryId: 'date',
    nameKey: 'tools.dateConverter.name',
    descriptionKey: 'tools.dateConverter.description',
    icon: 'swap-horizontal-outline',
    keywords: {
      en: ['nepali date', 'english date', 'bikram sambat', 'gregorian'],
      np: ['पात्रो', 'गते', 'तारिख'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'dateDifference',
    categoryId: 'date',
    nameKey: 'tools.dateDifference.name',
    descriptionKey: 'tools.dateDifference.description',
    icon: 'calendar-number-outline',
    keywords: {
      en: ['days between', 'duration'],
      np: ['दिन गन्ने', 'अवधि'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'ageCalculator',
    categoryId: 'date',
    nameKey: 'tools.ageCalculator.name',
    descriptionKey: 'tools.ageCalculator.description',
    icon: 'calendar-outline',
    keywords: {
      en: ['birthday', 'date of birth', 'dob'],
      np: ['जन्ममिति', 'जन्मदिन'],
    },
    availability: 'available',
    calculators: ['ageBs', 'ageAd'],
  },
  {
    id: 'simpleInterest',
    categoryId: 'interest',
    nameKey: 'tools.simpleInterest.name',
    descriptionKey: 'tools.simpleInterest.description',
    icon: 'cash-outline',
    keywords: {
      en: ['gharelu byaj', 'loan interest', 'rate'],
      np: ['साधारण ब्याज', 'सयकडा', 'मूलधन'],
    },
    availability: 'available',
    calculators: ['simpleInterest'],
  },
  {
    id: 'compoundInterest',
    categoryId: 'interest',
    nameKey: 'tools.compoundInterest.name',
    descriptionKey: 'tools.compoundInterest.description',
    icon: 'trending-up-outline',
    keywords: {
      en: ['sahu byaj', 'compounding', 'rate'],
      np: ['चक्रीय ब्याज', 'मिश्र ब्याज', 'सयकडा'],
    },
    availability: 'available',
    calculators: ['compoundInterest'],
  },
  {
    id: 'emiCalculator',
    categoryId: 'interest',
    nameKey: 'tools.emiCalculator.name',
    descriptionKey: 'tools.emiCalculator.description',
    icon: 'card-outline',
    keywords: {
      en: ['installment', 'instalment', 'loan'],
      np: ['किस्ता', 'ऋण'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'landUnitConverter',
    categoryId: 'land',
    nameKey: 'tools.landUnitConverter.name',
    descriptionKey: 'tools.landUnitConverter.description',
    icon: 'map-outline',
    keywords: {
      en: [
        'bigha',
        'kattha',
        'dhur',
        'ropani',
        'aana',
        'paisa',
        'daam',
        'area',
      ],
      np: ['बिघा', 'कट्ठा', 'धुर', 'रोपनी', 'आना', 'पैसा', 'दाम', 'क्षेत्रफल'],
    },
    availability: 'available',
    calculators: ['terai', 'hillMountain'],
  },
  {
    id: 'landValuation',
    categoryId: 'land',
    nameKey: 'tools.landValuation.name',
    descriptionKey: 'tools.landValuation.description',
    icon: 'pricetag-outline',
    keywords: {
      en: ['price', 'value', 'cost'],
      np: ['मूल्य', 'भाउ', 'मोल'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'boundaryCalculator',
    categoryId: 'land',
    nameKey: 'tools.boundaryCalculator.name',
    descriptionKey: 'tools.boundaryCalculator.description',
    icon: 'locate-outline',
    keywords: {
      en: [
        'point of beginning',
        'survey',
        'bearing',
        'coordinates',
        'perimeter',
        'area',
        'closure',
        'plot',
      ],
      np: ['सर्भे', 'नापी', 'कित्ता', 'साँध'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'simpleCalculator',
    categoryId: 'general',
    nameKey: 'tools.simpleCalculator.name',
    descriptionKey: 'tools.simpleCalculator.description',
    icon: 'calculator-outline',
    keywords: {
      en: ['basic calculator', 'arithmetic'],
      np: ['सामान्य क्यालकुलेटर', 'हिसाब'],
    },
    availability: 'available',
    calculators: ['basic'],
  },
  {
    id: 'weightConverter',
    categoryId: 'general',
    nameKey: 'tools.weightConverter.name',
    descriptionKey: 'tools.weightConverter.description',
    icon: 'scale-outline',
    keywords: {
      en: ['kilogram', 'kg', 'gram', 'pound', 'mass'],
      np: ['केजी', 'किलो', 'ग्राम'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'lengthConverter',
    categoryId: 'general',
    nameKey: 'tools.lengthConverter.name',
    descriptionKey: 'tools.lengthConverter.description',
    icon: 'resize-outline',
    keywords: {
      en: ['metre', 'meter', 'feet', 'inch', 'kilometre', 'distance'],
      np: ['मिटर', 'फिट', 'इन्च', 'दूरी'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'volumeConverter',
    categoryId: 'general',
    nameKey: 'tools.volumeConverter.name',
    descriptionKey: 'tools.volumeConverter.description',
    icon: 'beaker-outline',
    keywords: {
      en: ['litre', 'liter', 'millilitre', 'gallon', 'capacity'],
      np: ['लिटर', 'मिलिलिटर'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'temperatureConverter',
    categoryId: 'general',
    nameKey: 'tools.temperatureConverter.name',
    descriptionKey: 'tools.temperatureConverter.description',
    icon: 'thermometer-outline',
    keywords: {
      en: ['degree', 'centigrade'],
      np: ['डिग्री'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'traditionalMeasurements',
    categoryId: 'general',
    nameKey: 'tools.traditionalMeasurements.name',
    descriptionKey: 'tools.traditionalMeasurements.description',
    icon: 'basket-outline',
    keywords: {
      en: ['muri', 'pathi', 'mana', 'manna', 'grain'],
      np: ['अन्न', 'मुरी', 'पाथी', 'माना'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'loanManager',
    categoryId: 'management',
    nameKey: 'tools.loanManager.name',
    descriptionKey: 'tools.loanManager.description',
    icon: 'wallet-outline',
    keywords: {
      en: ['debt', 'lending', 'borrow'],
      np: ['सापटी', 'कर्जा'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'shareManager',
    categoryId: 'management',
    nameKey: 'tools.shareManager.name',
    descriptionKey: 'tools.shareManager.description',
    icon: 'pie-chart-outline',
    keywords: {
      en: ['stock', 'portfolio', 'ipo'],
      np: ['लगानी', 'आईपीओ'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'groupSaving',
    categoryId: 'management',
    nameKey: 'tools.groupSaving.name',
    descriptionKey: 'tools.groupSaving.description',
    icon: 'people-outline',
    keywords: {
      en: ['dhukuti', 'cooperative', 'savings'],
      np: ['ढुकुटी', 'सहकारी', 'समूह'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'quiz',
    categoryId: 'freePlay',
    nameKey: 'tools.quiz.name',
    descriptionKey: 'tools.quiz.description',
    icon: 'help-circle-outline',
    keywords: {
      en: ['questions', 'trivia', 'game'],
      np: ['क्विज', 'प्रश्न', 'खेल'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'ticTacToe',
    categoryId: 'freePlay',
    nameKey: 'tools.ticTacToe.name',
    descriptionKey: 'tools.ticTacToe.description',
    icon: 'grid-outline',
    keywords: {
      en: ['noughts and crosses', 'xo', 'game'],
      np: ['खेल'],
    },
    availability: 'comingSoon',
  },
  {
    id: 'ludo',
    categoryId: 'freePlay',
    nameKey: 'tools.ludo.name',
    descriptionKey: 'tools.ludo.description',
    icon: 'dice-outline',
    keywords: {
      en: ['dice', 'board game', 'game'],
      np: ['पासा', 'खेल'],
    },
    availability: 'comingSoon',
  },
];
