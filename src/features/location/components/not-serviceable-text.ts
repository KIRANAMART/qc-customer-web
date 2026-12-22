import { launchMonthText } from '@/lib/location/delivery-text';
import type { ChosenLocation } from '@/lib/location/types';

/** Heading and line of the not-serviceable page, by reason (STR-W4.3). */
export function notServiceableText({ place, delivery }: ChosenLocation): {
  title: string;
  text: string;
} {
  const { city, reason } = delivery;
  if (reason === 'coming_soon' && city) {
    return {
      title: `We are coming to ${city.name}`,
      text: city.expectedLaunchMonth
        ? `We plan to start in ${launchMonthText(city.expectedLaunchMonth)}. Leave your number and we will tell you.`
        : 'We are getting ready. Leave your number and we will tell you.'
    };
  }
  if (city) {
    return {
      title: "We don't deliver here yet",
      text: `${city.name} is open, but ${place.area} is outside our delivery area for now.`
    };
  }
  return {
    title: place.city ? `We are not in ${place.city} yet` : 'We are not here yet',
    text: 'Your number also helps us decide where to open next.'
  };
}
