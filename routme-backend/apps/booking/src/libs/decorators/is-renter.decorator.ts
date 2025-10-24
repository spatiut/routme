import { SetMetadata } from '@nestjs/common';

export const IS_RENTER_KEY = 'isRenter';
export const IsRenter = () => SetMetadata(IS_RENTER_KEY, true);