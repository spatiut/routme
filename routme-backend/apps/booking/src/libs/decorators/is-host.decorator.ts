import { SetMetadata } from '@nestjs/common';

export const IS_HOST_KEY = 'isHost';
export const IsHost = () => SetMetadata(IS_HOST_KEY, true);