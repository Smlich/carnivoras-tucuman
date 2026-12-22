export const HOLIDAY_CAMPAIGN_DEFAULT_ENABLED = true;

export function isHolidayActive(settings) {
  return settings?.seasonal?.enabled !== false && settings?.seasonal?.themeId !== 'none';
}

export function isHolidaySnowEnabled(settings) {
  return isHolidayActive(settings) && settings?.seasonal?.snowEnabled !== false;
}

export function isHolidayGarlandEnabled(settings) {
  return isHolidayActive(settings) && settings?.seasonal?.garlandEnabled !== false;
}
