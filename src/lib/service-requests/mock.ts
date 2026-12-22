import { ApiError } from '@/lib/api/errors';
import { MOCK_FAILING_PHONE, mockAuthAdapter } from '@/lib/auth/adapters/mock';
import { mockDelivery } from '@/lib/location/delivery/mock';
import { hasStore } from '@/lib/location/types';
import type { ServiceRequestAdapter } from './types';

const saved = new Set<string>();

/** In memory. +91 90000 00001 always fails, like in the mock login. */
export const mockServiceRequests: ServiceRequestAdapter = {
  async create({ phone, pincode, point }, accessToken) {
    if (phone === MOCK_FAILING_PHONE) throw new ApiError('SERVER_ERROR');
    if (hasStore(mockDelivery(point))) {
      throw new ApiError('PLACE_ALREADY_SERVED', {
        message: 'Good news: we already deliver here.'
      });
    }
    const key = `${phone} ${pincode}`;
    const known = saved.has(key);
    saved.add(key);
    const customer = accessToken ? await mockAuthAdapter.me(accessToken) : null;
    return { alreadyRequested: known && customer?.phone === phone };
  }
};
