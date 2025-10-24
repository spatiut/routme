import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UserProfileModule } from './user-profile/user-profile.module';
@Module({
  imports: [
    AuthModule,
    UserProfileModule,
  ],
})
export class AppModule {}