import type { AddressInput, AddressLabel } from './types';

export const LABEL_TEXT: Record<AddressLabel, string> = {
  home: 'Home',
  work: 'Work',
  other: 'Other'
};

type Named = Pick<AddressInput, 'label' | 'customLabel'>;

/** "Home", "Work" or its own name. */
export function addressName({ label, customLabel }: Named): string {
  return label === 'other' && customLabel ? customLabel : LABEL_TEXT[label];
}

type Lines = Pick<AddressInput, 'house' | 'buildingStreet' | 'area' | 'city' | 'pincode'>;

/** "12, 2nd floor, Lakeview Apartments, 100 Feet Road, Bengaluru 560038" */
export function addressLine({ house, buildingStreet, area, city, pincode }: Lines): string {
  return `${house}, ${buildingStreet}, ${area}, ${city ? `${city} ` : ''}${pincode}`;
}
