import type { components } from '@kiranamart/api-customer';
import { backendClient, bearer, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import { ApiError } from '@/lib/api/errors';
import { toDelivery } from '@/lib/location/delivery/laravel';
import type { AddressBookAdapter, AddressInput, CustomerAddress } from '../types';

type Schemas = components['schemas'];

function toAddress(a: Schemas['CustomerAddressResource']): CustomerAddress {
  return {
    id: a.id,
    label: a.label,
    customLabel: a.custom_label,
    house: a.house,
    buildingStreet: a.building_street,
    landmark: a.landmark,
    area: a.area,
    city: a.city,
    pincode: a.pincode,
    point: { latitude: a.latitude, longitude: a.longitude },
    receiverName: a.receiver_name,
    receiverPhone: a.receiver_phone,
    isDefault: a.is_default,
    lastUsedAt: a.last_used_at,
    delivery: toDelivery(a.delivery)
  };
}

/** The backend wants every field of the form, also the empty ones. */
function toRequest(input: AddressInput): Schemas['SaveAddressRequest'] {
  return {
    label: input.label,
    custom_label: input.customLabel,
    house: input.house,
    building_street: input.buildingStreet,
    landmark: input.landmark,
    area: input.area,
    city: input.city,
    pincode: input.pincode,
    latitude: input.point.latitude,
    longitude: input.point.longitude,
    receiver_name: input.receiverName,
    receiver_phone: input.receiverPhone,
    is_default: input.isDefault
  };
}

const FORM_NAMES: Record<string, string> = {
  custom_label: 'customLabel',
  building_street: 'buildingStreet',
  receiver_name: 'receiverName',
  receiver_phone: 'receiverPhone'
};

/** Backend field names -> names of our form, so a message lands on its field. */
async function withFormFields<T>(run: Promise<T>): Promise<T> {
  try {
    return await run;
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'VALIDATION_FAILED') throw e;
    const fields = Object.fromEntries(
      Object.entries(e.fields).map(([name, message]) => [FORM_NAMES[name] ?? name, message])
    );
    throw new ApiError(e.code, { message: e.message, requestId: e.requestId, fields });
  }
}

const one = (id: string, token: string) => ({
  ...bearer(token),
  params: { path: { address: id } }
});

export function createLaravelAddressBook(options: BackendOptions = {}): AddressBookAdapter {
  const api = () => backendClient(options);

  return {
    async list(token) {
      const body = await callBackend(() => api().GET('/addresses', bearer(token)));
      return { addresses: body.data.map(toAddress), limit: body.meta.limit };
    },
    async create(token, input) {
      const { data } = await withFormFields(
        callBackend(() => api().POST('/addresses', { ...bearer(token), body: toRequest(input) }))
      );
      return toAddress(data);
    },
    async update(token, id, input) {
      const { data } = await withFormFields(
        callBackend(() =>
          api().PATCH('/addresses/{address}', { ...one(id, token), body: toRequest(input) })
        )
      );
      return toAddress(data);
    },
    async remove(token, id) {
      await callBackend(() => api().DELETE('/addresses/{address}', one(id, token)));
    },
    async makeDefault(token, id) {
      const { data } = await callBackend(() =>
        api().POST('/addresses/{address}/make-default', one(id, token))
      );
      return toAddress(data);
    },
    async use(token, id) {
      const { data } = await callBackend(() =>
        api().POST('/addresses/{address}/use', one(id, token))
      );
      return toAddress(data);
    }
  };
}
