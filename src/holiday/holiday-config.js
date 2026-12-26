export const HOLIDAY_CAMPAIGN_DEFAULT_ENABLED = true;
export const DEFAULT_SEASONAL_THEME_ID = 'new-year';
export const SEASONAL_CAMPAIGN_EPOCH = '2027-new-year';

export const NEW_YEAR_SEASONAL_PRESET = {
  enabled: HOLIDAY_CAMPAIGN_DEFAULT_ENABLED,
  themeId: DEFAULT_SEASONAL_THEME_ID,
  campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
  badge: 'Año Nuevo 2027',
  announcementText: 'Empezá el 2027 cultivando vida real · Retiro sin cargo en San Miguel y envíos por Uber',
  eyebrow: 'Temporada 2027 · Vivero en Tucumán',
  titlePrefix: 'Empezá el 2027 con una carnívora',
  titleEmphasis: 'viva y real.',
  lead: 'Renová tu escritorio, balcón o patio este Año Nuevo (o sorprendé en Reyes): ejemplares aclimatados en Tucumán, guía ilustrada incluida y atención directa por WhatsApp.',
  primaryCtaLabel: 'Ver combos para empezar 2027',
  primaryCtaHref: '/catalogo.html?categoria=combos',
  secondaryCtaLabel: 'Consultar por WhatsApp',
  whatsappGiftMessage: 'Hola, quiero consultar opciones de plantas carnívoras para empezar el 2027 o regalar en Reyes.',
  deliveryNote: 'Retiro sin cargo en Asunción 1474 (San Miguel de Tucumán) y envíos por Uber en Gran Tucumán.',
  garlandEnabled: true,
  snowEnabled: true,
  catalogGiftBadgeEnabled: true,
  catalogGiftBadgeLabel: 'Ideal 2027 · Reyes',
  cartGiftOptionEnabled: true,
};

export const CHRISTMAS_SEASONAL_PRESET = {
  enabled: true,
  themeId: 'christmas',
  campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
  badge: 'Especial Fiestas',
  announcementText: 'Regalá una carnívora viva estas Fiestas · Retiro en San Miguel y envíos por Uber',
  eyebrow: 'Especial Fiestas · Tucumán',
  titlePrefix: 'Regalá una planta carnívora',
  titleEmphasis: 'viva y real.',
  lead: 'Una idea original para Navidad y Reyes: ejemplares aclimatados en Tucumán, guía ilustrada incluida y entrega coordinada por WhatsApp.',
  primaryCtaLabel: 'Ver combos para regalar',
  primaryCtaHref: '/catalogo.html?categoria=combos',
  secondaryCtaLabel: 'Consultar regalo por WhatsApp',
  whatsappGiftMessage: 'Hola, quiero consultar opciones de plantas carnívoras para regalar en estas Fiestas.',
  deliveryNote: 'Retiro sin cargo en Asunción 1474 (San Miguel de Tucumán) y envíos por Uber en Gran Tucumán.',
  garlandEnabled: true,
  snowEnabled: true,
  catalogGiftBadgeEnabled: true,
  catalogGiftBadgeLabel: 'Regalo de Fiestas',
  cartGiftOptionEnabled: true,
};

export function getActiveSeasonalTheme(settings) {
  const seasonal = settings?.seasonal;
  if (seasonal?.enabled === false || seasonal?.themeId === 'none') {
    return 'off';
  }
  if (seasonal?.themeId === 'christmas') {
    return 'christmas';
  }
  return 'new-year';
}

export function isHolidayActive(settings) {
  return getActiveSeasonalTheme(settings) !== 'off';
}

export function isNewYearTheme(settings) {
  return getActiveSeasonalTheme(settings) === 'new-year';
}

export function isChristmasTheme(settings) {
  return getActiveSeasonalTheme(settings) === 'christmas';
}

export function isHolidaySnowEnabled(settings) {
  return isHolidayActive(settings) && settings?.seasonal?.snowEnabled !== false;
}

export function isHolidayGarlandEnabled(settings) {
  return isHolidayActive(settings) && settings?.seasonal?.garlandEnabled !== false;
}

/** Devuelve la etiqueta promocional activa para tarjetas destacadas del catálogo desde la config estacional. */
export function getCatalogGiftBadgeLabel(settings) {
  const customLabel = String(settings?.seasonal?.catalogGiftBadgeLabel || '').trim();
  if (customLabel) return customLabel;
  return isChristmasTheme(settings)
    ? CHRISTMAS_SEASONAL_PRESET.catalogGiftBadgeLabel
    : NEW_YEAR_SEASONAL_PRESET.catalogGiftBadgeLabel;
}
