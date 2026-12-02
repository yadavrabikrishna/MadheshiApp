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
  /**
   * The platform's official brand color for its icon, per theme. `null` (the
   * website, which has no brand color) means the app's own primary color.
   */
  brandColor: { light: string; dark: string } | null;
}

/**
 * The Madheshi website and social destinations, in the approved order. These
 * links are shown only on the About Madheshi screen.
 *
 * Brand colors: each platform's icon uses its official color (Facebook blue,
 * Instagram pink, TikTok black, WhatsApp green, Telegram blue, Viber purple).
 * TikTok's black would disappear on the dark theme, so it is white there.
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
    brandColor: null,
  },
  {
    id: 'facebook',
    labelKey: 'about.link.facebook',
    url: 'https://www.facebook.com/madheship2/',
    icon: 'logo-facebook',
    brandColor: { light: '#1877F2', dark: '#1877F2' },
  },
  {
    id: 'instagram',
    labelKey: 'about.link.instagram',
    url: 'https://www.instagram.com/madheshi.p2',
    icon: 'logo-instagram',
    brandColor: { light: '#E4405F', dark: '#E4405F' },
  },
  {
    id: 'tiktok',
    labelKey: 'about.link.tiktok',
    url: 'https://www.tiktok.com/@madheshi.p2',
    icon: 'logo-tiktok',
    brandColor: { light: '#000000', dark: '#FFFFFF' },
  },
  {
    id: 'whatsapp',
    labelKey: 'about.link.whatsapp',
    url: 'https://www.whatsapp.com/channel/0029VbDSGWYCMY0B9OzxwA3I',
    icon: 'logo-whatsapp',
    brandColor: { light: '#25D366', dark: '#25D366' },
  },
  {
    id: 'telegram',
    labelKey: 'about.link.telegram',
    url: 'https://t.me/madheshi_p2',
    icon: 'paper-plane',
    brandColor: { light: '#26A5E4', dark: '#26A5E4' },
  },
  {
    id: 'viber',
    labelKey: 'about.link.viber',
    url: 'https://invite.viber.com/?g2=AQB9JnudLwbmelcObENidwwHF%2BBG%2FSRaJVq5puCuTbNgKz9PlOoxekiIV7EpcoF7',
    icon: 'chatbubble-ellipses',
    brandColor: { light: '#7360F2', dark: '#7360F2' },
  },
];
