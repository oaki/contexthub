export const SITE = 'https://contexthub.uk';
export const SITE_NAME = 'ContextHub';
export const AUTHOR = 'Pavol Bincik';
export const EMAIL = 'hello@contexthub.uk';

export const absolute = (path: string): string => new URL(path, SITE).href;
export const isoDay = (date: Date): string => date.toISOString().slice(0, 10);
export const longDate = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
