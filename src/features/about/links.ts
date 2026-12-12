import type { IconName } from '../../components';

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
  /** The platform name, always in English: it is never translated or changed with the app language. */
  label: string;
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
    label: 'Website',
    url: 'https://madheshi.com',
    icon: 'globe-outline',
    brandColor: null,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/madheship2/',
    icon: 'logo-facebook',
    brandColor: { light: '#1877F2', dark: '#1877F2' },
  },
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/madheshi.p2',
    icon: 'logo-instagram',
    brandColor: { light: '#E4405F', dark: '#E4405F' },
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    url: 'https://www.tiktok.com/@madheshi.p2',
    icon: 'logo-tiktok',
    brandColor: { light: '#000000', dark: '#FFFFFF' },
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://www.whatsapp.com/channel/0029VbDSGWYCMY0B9OzxwA3I',
    icon: 'logo-whatsapp',
    brandColor: { light: '#25D366', dark: '#25D366' },
  },
  {
    id: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/madheshi_p2',
    icon: 'paper-plane',
    brandColor: { light: '#26A5E4', dark: '#26A5E4' },
  },
  {
    id: 'viber',
    label: 'Viber',
    url: 'https://invite.viber.com/?g2=AQB9JnudLwbmelcObENidwwHF%2BBG%2FSRaJVq5puCuTbNgKz9PlOoxekiIV7EpcoF7',
    icon: 'chatbubble-ellipses',
    brandColor: { light: '#7360F2', dark: '#7360F2' },
  },
];

/**
 * The official, published Privacy Policy (verified by the project owner in
 * Issue #120). The policy lives on the website and is not copied into the app.
 */
export const PRIVACY_POLICY_URL = 'https://madheshi.com/privacy-policy/';

/**
 * The Madheshi listing on Google Play (Issue #152): shared by the Share App row
 * so an invitation always carries the right address.
 */
export const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.madheshi';

/**
 * The one contact method (Issue #140): an email address, shown on the Contact Us
 * screen and opened with a `mailto:` link. No form, phone number or other
 * contact detail is part of the app.
 */
export const CONTACT_EMAIL = 'madheshi.p2@gmail.com';
