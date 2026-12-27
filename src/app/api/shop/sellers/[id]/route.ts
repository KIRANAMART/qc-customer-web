// GET /api/shop/sellers/{vendor id} -> "About this seller"
import type { NextRequest } from 'next/server';
import { ApiError } from '@/lib/api/errors';
import { readRoute } from '@/lib/api/json-route';
import { getShop } from '@/lib/shop/adapters';

export const GET = readRoute(
  async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    if (!/^[0-9a-z]{26}$/i.test(id)) throw new ApiError('NOT_FOUND');
    return getShop().seller(id);
  }
);
