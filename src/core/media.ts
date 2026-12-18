// Local media registry. Simulated emails point at these bundled files by key.
// A real provider adapter will instead hand back cached, downloaded files.
const MEDIA: Record<string, number> = {
  'beach-01': require('../../assets/media/beach-01.jpg'),
  'beach-02': require('../../assets/media/beach-02.jpg'),
  paddle: require('../../assets/media/paddle.jpg'),
  sunset: require('../../assets/media/sunset.jpg'),
  'garden-01': require('../../assets/media/garden-01.jpg'),
  'garden-02': require('../../assets/media/garden-02.jpg'),
  'concept-b2': require('../../assets/media/concept-b2.jpg'),
  'concept-b3': require('../../assets/media/concept-b3.jpg'),
  'promo-winter': require('../../assets/media/promo-winter.jpg'),
  'weekly-hero': require('../../assets/media/weekly-hero.jpg'),
  'trail-recap': require('../../assets/media/trail-recap.mp4'),
  'trail-recap-poster': require('../../assets/media/trail-recap-poster.jpg'),
  'logo-motion': require('../../assets/media/logo-motion.mp4'),
  'logo-motion-poster': require('../../assets/media/logo-motion-poster.jpg'),
};

export function media(key: string | undefined): number | undefined {
  return key ? MEDIA[key] : undefined;
}
