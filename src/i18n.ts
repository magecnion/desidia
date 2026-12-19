export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'es';

export type Localized = Partial<Record<Locale, string>>;

/** Returns the text for `locale`, falling back to the default locale when it is empty. */
export function localize(value: Localized, locale: Locale): string | undefined {
  return value[locale] ?? value[defaultLocale];
}

export function localePath(locale: Locale, ...segments: string[]): string {
  return `/${[locale, ...segments].map(encodeURIComponent).join('/')}/`;
}

export const ui = {
  es: {
    language: 'Español',
    murals: 'Murales',
    artists: 'Artistas',
    map: 'Mapa de murales',
    noMurals: 'Todavía no hay murales.',
    noArtists: 'Todavía no hay artistas.',
    year: 'Año',
    location: 'Ubicación',
    openMap: 'Ver en Google Maps',
    images: 'Imágenes',
    audios: 'Audio',
    videos: 'Vídeos',
    links: 'Enlaces',
    commit: 'Commit',
  },
  en: {
    language: 'English',
    murals: 'Murals',
    artists: 'Artists',
    map: 'Mural map',
    noMurals: 'No murals yet.',
    noArtists: 'No artists yet.',
    year: 'Year',
    location: 'Location',
    openMap: 'View on Google Maps',
    images: 'Images',
    audios: 'Audio',
    videos: 'Videos',
    links: 'Links',
    commit: 'Commit',
  },
} satisfies Record<Locale, Record<string, string>>;
