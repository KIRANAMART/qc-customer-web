import { z } from 'zod';

/** 5 decimals are about one metre: exact enough for a gate, and no more than we need to keep. */
const coordinate = (limit: number) =>
  z
    .number()
    .min(-limit)
    .max(limit)
    .transform((n) => Number(n.toFixed(5)));

export const pointSchema = z.object({ latitude: coordinate(90), longitude: coordinate(180) });

export const placeSchema = z.object({
  area: z.string().trim().min(1).max(150),
  city: z.string().trim().min(1).max(80).nullable(),
  pincode: z
    .string()
    .regex(/^[1-9]\d{5}$/)
    .nullable()
});

export const setLocationSchema = z.object({ point: pointSchema, place: placeSchema });
export type SetLocationInput = z.infer<typeof setLocationSchema>;

export const chooseAddressSchema = z.object({ addressId: z.string().min(1).max(64) });

const deliverySchema = z.object({
  serviceable: z.boolean(),
  reason: z.enum(['outside', 'coming_soon', 'closed']).nullable(),
  store: z.object({ id: z.string(), name: z.string() }).nullable(),
  city: z.object({ name: z.string(), expectedLaunchMonth: z.string().nullable() }).nullable(),
  etaMinutes: z.number().nullable(),
  nextOpeningAt: z.string().nullable(),
  closureName: z.string().nullable()
});

/** The cookie comes from the browser, so it is checked like any input. */
export const chosenLocationSchema = z.object({
  point: pointSchema,
  place: placeSchema,
  address: z.object({ id: z.string(), name: z.string(), customerId: z.string() }).nullable(),
  delivery: deliverySchema,
  checkedAt: z.iso.datetime()
});
