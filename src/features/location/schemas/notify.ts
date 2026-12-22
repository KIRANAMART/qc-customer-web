import { z } from 'zod';
import { phoneE164Schema } from '@/features/auth/schemas/phone';

export const notifySchema = z.object({ phone: phoneE164Schema });
