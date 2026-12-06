import type { TranslationKey } from '../../i18n';

/** How a body block is drawn: plain text, a numbered step list, a formula or a worked example. */
export type HelpBlockKind = 'text' | 'steps' | 'formula' | 'example';

export interface HelpBlock {
  kind: HelpBlockKind;
  textKey: TranslationKey;
}

export interface HelpItem {
  id: string;
  questionKey: TranslationKey;
  blocks: readonly HelpBlock[];
}

export interface HelpCategory {
  id: string;
  titleKey: TranslationKey;
  items: readonly HelpItem[];
}

/**
 * The Help & FAQ content. The wording lives in `src/i18n/resources` (English
 * defines the keys, Nepali must match), so the help is bundled with the app
 * and needs no network. Only implemented behavior is documented here.
 */
export const HELP_CATEGORIES: readonly HelpCategory[] = [
  {
    id: 'news',
    titleKey: 'help.cat.news',
    items: [
      {
        id: 'read',
        questionKey: 'help.news.read.q',
        blocks: [{ kind: 'text', textKey: 'help.news.read.1' }],
      },
      {
        id: 'save',
        questionKey: 'help.news.save.q',
        blocks: [
          { kind: 'steps', textKey: 'help.news.save.1' },
          { kind: 'text', textKey: 'help.news.save.2' },
        ],
      },
      {
        id: 'refresh',
        questionKey: 'help.news.refresh.q',
        blocks: [{ kind: 'text', textKey: 'help.news.refresh.1' }],
      },
      {
        id: 'offline',
        questionKey: 'help.news.offline.q',
        blocks: [
          { kind: 'text', textKey: 'help.news.offline.1' },
          { kind: 'text', textKey: 'help.news.offline.2' },
        ],
      },
    ],
  },
  {
    id: 'interest',
    titleKey: 'help.cat.interest',
    items: [
      {
        id: 'steps',
        questionKey: 'help.interest.steps.q',
        blocks: [{ kind: 'steps', textKey: 'help.interest.steps.1' }],
      },
      {
        id: 'types',
        questionKey: 'help.interest.types.q',
        blocks: [
          { kind: 'text', textKey: 'help.interest.types.1' },
          { kind: 'text', textKey: 'help.interest.types.2' },
        ],
      },
      {
        id: 'rate',
        questionKey: 'help.interest.rate.q',
        blocks: [
          { kind: 'text', textKey: 'help.interest.rate.1' },
          { kind: 'text', textKey: 'help.interest.rate.2' },
          { kind: 'text', textKey: 'help.interest.rate.3' },
          { kind: 'text', textKey: 'help.interest.rate.4' },
        ],
      },
      {
        id: 'duration',
        questionKey: 'help.interest.duration.q',
        blocks: [
          { kind: 'text', textKey: 'help.interest.duration.1' },
          { kind: 'text', textKey: 'help.interest.duration.2' },
          { kind: 'text', textKey: 'help.interest.duration.3' },
        ],
      },
      {
        id: 'simple',
        questionKey: 'help.interest.simple.q',
        blocks: [
          { kind: 'formula', textKey: 'help.interest.simple.1' },
          { kind: 'text', textKey: 'help.interest.simple.2' },
          { kind: 'example', textKey: 'help.interest.simple.3' },
          { kind: 'example', textKey: 'help.interest.simple.4' },
        ],
      },
      {
        id: 'compound',
        questionKey: 'help.interest.compound.q',
        blocks: [
          { kind: 'text', textKey: 'help.interest.compound.1' },
          { kind: 'formula', textKey: 'help.interest.compound.2' },
          { kind: 'text', textKey: 'help.interest.compound.3' },
          { kind: 'example', textKey: 'help.interest.compound.4' },
          { kind: 'example', textKey: 'help.interest.compound.5' },
          { kind: 'example', textKey: 'help.interest.compound.6' },
        ],
      },
    ],
  },
  {
    id: 'age',
    titleKey: 'help.cat.age',
    items: [
      {
        id: 'steps',
        questionKey: 'help.age.steps.q',
        blocks: [{ kind: 'steps', textKey: 'help.age.steps.1' }],
      },
      {
        id: 'systems',
        questionKey: 'help.age.systems.q',
        blocks: [
          { kind: 'text', textKey: 'help.age.systems.1' },
          { kind: 'text', textKey: 'help.age.systems.2' },
          { kind: 'text', textKey: 'help.age.systems.3' },
        ],
      },
      {
        id: 'rules',
        questionKey: 'help.age.rules.q',
        blocks: [
          { kind: 'formula', textKey: 'help.age.rules.1' },
          { kind: 'text', textKey: 'help.age.rules.2' },
          { kind: 'example', textKey: 'help.age.rules.3' },
          { kind: 'example', textKey: 'help.age.rules.4' },
        ],
      },
      {
        id: 'approx',
        questionKey: 'help.age.approx.q',
        blocks: [
          { kind: 'text', textKey: 'help.age.approx.1' },
          { kind: 'text', textKey: 'help.age.approx.2' },
        ],
      },
    ],
  },
  {
    id: 'land',
    titleKey: 'help.cat.land',
    items: [
      {
        id: 'steps',
        questionKey: 'help.land.steps.q',
        blocks: [
          { kind: 'steps', textKey: 'help.land.steps.1' },
          { kind: 'text', textKey: 'help.land.steps.2' },
        ],
      },
      {
        id: 'units',
        questionKey: 'help.land.units.q',
        blocks: [
          { kind: 'text', textKey: 'help.land.units.1' },
          { kind: 'formula', textKey: 'help.land.units.2' },
        ],
      },
      {
        id: 'how',
        questionKey: 'help.land.how.q',
        blocks: [
          { kind: 'text', textKey: 'help.land.how.1' },
          { kind: 'formula', textKey: 'help.land.how.2' },
          { kind: 'text', textKey: 'help.land.how.3' },
          { kind: 'text', textKey: 'help.land.how.4' },
        ],
      },
      {
        id: 'examples',
        questionKey: 'help.land.examples.q',
        blocks: [
          { kind: 'text', textKey: 'help.land.examples.1' },
          { kind: 'example', textKey: 'help.land.examples.2' },
          { kind: 'example', textKey: 'help.land.examples.3' },
          { kind: 'example', textKey: 'help.land.examples.4' },
        ],
      },
    ],
  },
  {
    id: 'basic',
    titleKey: 'help.cat.basic',
    items: [
      {
        id: 'steps',
        questionKey: 'help.basic.steps.q',
        blocks: [{ kind: 'steps', textKey: 'help.basic.steps.1' }],
      },
      {
        id: 'keys',
        questionKey: 'help.basic.keys.q',
        blocks: [
          { kind: 'text', textKey: 'help.basic.keys.1' },
          { kind: 'text', textKey: 'help.basic.keys.2' },
          { kind: 'text', textKey: 'help.basic.keys.3' },
        ],
      },
      {
        id: 'order',
        questionKey: 'help.basic.order.q',
        blocks: [
          { kind: 'text', textKey: 'help.basic.order.1' },
          { kind: 'example', textKey: 'help.basic.order.2' },
        ],
      },
      {
        id: 'percent',
        questionKey: 'help.basic.percent.q',
        blocks: [
          { kind: 'text', textKey: 'help.basic.percent.1' },
          { kind: 'example', textKey: 'help.basic.percent.2' },
          { kind: 'text', textKey: 'help.basic.percent.3' },
          { kind: 'example', textKey: 'help.basic.percent.4' },
        ],
      },
      {
        id: 'results',
        questionKey: 'help.basic.results.q',
        blocks: [
          { kind: 'text', textKey: 'help.basic.results.1' },
          { kind: 'text', textKey: 'help.basic.results.2' },
          { kind: 'text', textKey: 'help.basic.results.3' },
        ],
      },
      {
        id: 'offline',
        questionKey: 'help.basic.offline.q',
        blocks: [{ kind: 'text', textKey: 'help.basic.offline.1' }],
      },
    ],
  },
  {
    id: 'general',
    titleKey: 'help.cat.general',
    items: [
      {
        id: 'language',
        questionKey: 'help.general.language.q',
        blocks: [
          { kind: 'text', textKey: 'help.general.language.1' },
          { kind: 'text', textKey: 'help.general.language.2' },
        ],
      },
      {
        id: 'startup',
        questionKey: 'help.general.startup.q',
        blocks: [{ kind: 'text', textKey: 'help.general.startup.1' }],
      },
      {
        id: 'offline',
        questionKey: 'help.general.offline.q',
        blocks: [
          { kind: 'text', textKey: 'help.general.offline.1' },
          { kind: 'text', textKey: 'help.general.offline.2' },
        ],
      },
      {
        id: 'links',
        questionKey: 'help.general.links.q',
        blocks: [{ kind: 'text', textKey: 'help.general.links.1' }],
      },
    ],
  },
];
