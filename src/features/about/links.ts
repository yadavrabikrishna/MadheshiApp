import type { IconName } from '../../components';
import type { TranslationKey } from '../../i18n';

export type AboutLinkId =
  | 'website'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'whatsapp'
  | 'telegram'
  | 'viber';

export interface AboutLink {
  id: AboutLinkId;
  labelKey: TranslationKey;
  /** The official address, exactly as supplied: never rewritten or shortened. */
  url: string;
  /** One distinct icon per platform (see the note below on Telegram and Viber). */
  icon: IconName;
}

/**
 * The Madheshi website and social destinations, in the approved order. These
 * links are shown only on the About Madheshi screen.
 *
 * Icons: the installed Ionicons set has brand logos for Facebook, Instagram,
 * TikTok and WhatsApp. It has none for Telegram or Viber, so those two use the
 * closest distinct Ionicons glyphs (a paper plane and a speech bubble) until the
 * owner supplies the official brand artwork; their visible labels name them.
 */
export const ABOUT_LINKS: readonly AboutLink[] = [
  {
    id: 'website',
    labelKey: 'about.link.website',
    url: 'https://madheshi.com',
    icon: 'globe-outline',
  },
  {
    id: 'facebook',
    labelKey: 'about.link.facebook',
    url: 'https://www.facebook.com/madheship2/',
    icon: 'logo-facebook',
  },
  {
    id: 'instagram',
    labelKey: 'about.link.instagram',
    url: 'https://www.instagram.com/madheshi.p2',
    icon: 'logo-instagram',
  },
  {
    id: 'tiktok',
    labelKey: 'about.link.tiktok',
    url: 'https://www.tiktok.com/@madheshi.p2',
    icon: 'logo-tiktok',
  },
  {
    id: 'whatsapp',
    labelKey: 'about.link.whatsapp',
    url: 'https://www.whatsapp.com/channel/0029VbDSGWYCMY0B9OzxwA3I',
    icon: 'logo-whatsapp',
  },
  {
    id: 'telegram',
    labelKey: 'about.link.telegram',
    url: 'https://t.me/madheshi_p2',
    icon: 'paper-plane',
  },
  {
    id: 'viber',
    labelKey: 'about.link.viber',
    url: 'https://invite.viber.com/?g2=AQB9JnudLwbmelcObENidwwHF%2BBG%2FSRaJVq5puCuTbNgKz9PlOoxekiIV7EpcoF7',
    icon: 'chatbubble-ellipses',
  },
];
