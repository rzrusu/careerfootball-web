export const DISCORD_URL = 'https://discord.gg/7QTK3waj42';

export const APP_STORE_ID = '6829703280';
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.rzrusu.profootballerlife';

/** The Google Play link for one spot on the site, so Play Console counts its installs under "website / <place>". */
export const playStoreUrl = (place: string) =>
  `${PLAY_STORE_URL}&referrer=${encodeURIComponent(`utm_source=website&utm_medium=${place}`)}`;

/** Saves beta sign-ups (halflantern-web repo, beta/). Set PUBLIC_BETA_SIGNUP_URL to try a local one. */
export const BETA_SIGNUP_URL = import.meta.env.PUBLIC_BETA_SIGNUP_URL ?? 'https://beta.profootballerlife.com/signup';
