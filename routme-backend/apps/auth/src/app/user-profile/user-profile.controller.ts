import {
  Body,
  Controller,
  Logger,
  Patch,
  Req,
  UnauthorizedException,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { UserProfileService } from './user-profile.service';
import { successResponse } from '../../lib/helpers/response.helpers';
import { JwtAuthGuard } from '../../lib/jwt/jwt-auth.guard';
import type { AuthenticatedRequest } from '../../lib/types/authenticated-request';
import { Roles } from '../../lib/decorators/roles.decorators';
import { UpdatePhoneDto } from '../../lib/dto/update/update-phone.dto';
import { UpdateAddressDto } from '../../lib/dto/update/update-address.dto';
import { UpdateBankInfoDto } from '../../lib/dto/update/update-bank-info.dto';
import { RolesGuard } from '../../lib/guards/roles.guard';
import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { BadRequestException, Get } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';

type UploadedFile = {
  /** fieldname, originalname, mimetype, etc. */
  fieldname: string;
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
};

@Controller('user-profile')
export class UserProfileController {
  constructor(
    private readonly userProfileService: UserProfileService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-phone')
  async updatePhone(
    @Body() dto: UpdatePhoneDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('Kimlik doğrulama başarısız.');
    }
    const result = await this.userProfileService.updatePhone(req.user.sub, dto);
    return successResponse('📱 Telefon numarası güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-address')
  async updateAddress(
    @Body() dto: UpdateAddressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('Kimlik doğrulama başarısız.');
    }
    const result = await this.userProfileService.updateAddress(req.user.sub, dto);
    return successResponse('📍 Adres bilgileri güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-host-profile-basic-info')
  @UseInterceptors(FileInterceptor('profilePhoto')) // 👈 input adı burada
  async updateHostProfileBasicInfo(
    @UploadedFile() file: { buffer: Buffer },
    @Body('hostName') hostName: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('Kimlik doğrulama başarısız.');
    }

    const result = await this.userProfileService.updateHostProfileBasicInfo(
      req.user.sub,
      hostName,
      file,
    );

    return successResponse('🖼️ Host profil bilgileri güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-bank-info')
  async updateBankInfo(
    @Body() dto: UpdateBankInfoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.userProfileService.updateBankInfo(req.user.sub, dto);
    return successResponse('🏦 Banka bilgileri güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-renter-profile-photo')
  @UseInterceptors(FileInterceptor('file')) // ✅ tek dosya intercept edilecek
  async updateRenterProfilePhoto(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file: { buffer: Buffer }, // ✅ tek dosya
  ) {
    if (!file) {
      throw new BadRequestException('Profil fotoğrafı yüklenmelidir.');
    }

    const result = await this.userProfileService.updateRenterProfilePhoto(req.user.sub, file);
    return successResponse('🖼️ Renter profil fotoğrafı güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('update-host-profile-photo')
  @UseInterceptors(FileInterceptor('file'))
  async updateHostProfilePhoto(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file: { buffer: Buffer }
  ) {
    if (!file) {
      throw new BadRequestException('Profil fotoğrafı yüklenmelidir.');
    }

    const result = await this.userProfileService.updateHostProfilePhoto(req.user.sub, file);
    return successResponse('🖼️ Host profil fotoğrafı güncellendi.', result);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('submit-driver-license')
  @UseInterceptors(AnyFilesInterceptor())
  async submitDriverLicense(
    @Req() req: AuthenticatedRequest,
    @UploadedFiles() files: UploadedFile[],
  ) {
    Logger.log('📥 Uploaded files meta:', files?.map(f => ({
      fieldname: f.fieldname,
      originalname: f.originalname,
      mimetype: f.mimetype,
      size: f.size,
      bufferSize: f.buffer?.length,
    })));
    let frontFile: UploadedFile | undefined;
    let backFile: UploadedFile | undefined;

    if (files.length === 2 && files.every(f => f.fieldname === 'file')) {
      // Web: aynı field name ile gelen 2 dosya
      [frontFile, backFile] = files;
    } else {
      // Mobil: front ve back olarak ayrı fieldname'ler
      frontFile = files.find(f => f.fieldname === 'front');
      backFile = files.find(f => f.fieldname === 'back');
    }

    if (!frontFile || !backFile) {
      throw new BadRequestException('Ehliyetin ön ve arka yüzü yüklenmelidir.');
    }

    await this.userProfileService.submitDriverLicense(req.user.sub, frontFile, backFile);

    return successResponse('📤 Ehliyet belgeleri alındı. Onay bekleniyor.');
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Patch('submit-identity')
  @UseInterceptors(AnyFilesInterceptor())
  async submitIdentity(
    @Req() req: AuthenticatedRequest,
    @UploadedFiles() files: UploadedFile[],
  ) {
    Logger.log('📥 Uploaded identity files:', files?.map(f => ({
      fieldname: f.fieldname,
      originalname: f.originalname,
      mimetype: f.mimetype,
      size: f.size,
      bufferSize: f.buffer?.length,
    })));
  
    let frontFile: UploadedFile | undefined;
    let backFile: UploadedFile | undefined;
  
    if (files.length === 2 && files.every(f => f.fieldname === 'file')) {
      // Web: aynı field name ile gelen 2 dosya
      [frontFile, backFile] = files;
    } else {
      // Mobil: front ve back olarak ayrı fieldname'ler
      frontFile = files.find(f => f.fieldname === 'front');
      backFile = files.find(f => f.fieldname === 'back');
    }
  
    if (!frontFile || !backFile) {
      throw new BadRequestException('Kimliğin ön ve arka yüzü yüklenmelidir.');
    }
  
    await this.userProfileService.submitIdentity(req.user.sub, frontFile, backFile);
  
    return successResponse('📤 Kimlik belgeleri alındı. Onay bekleniyor.');
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user')
  @Get('form-status')
  async getFormStatus(@Req() req: AuthenticatedRequest) {
    const userId = req.user.sub;

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['renterProfile', 'hostProfile'],
    });

    // sadece city kontrolü adres için yeterli
    const phone = !!user?.phoneNumber;
    const address = !!user?.city;
    const renterProfilePhoto = !!user?.renterProfile?.profilePhotoUrl;
    const hostProfilePhoto = !!user?.hostProfile?.profilePhotoUrl;
    const bankInfo =
      !!user?.hostProfile?.bankAccountName &&
      !!user?.hostProfile?.bankAccountIban;
    const hostProfileInfo = !!user?.hostProfile?.hostName;
    const identity =
      !!user?.hostProfile?.nationalIdentityPhotoFrontUrl &&
      !!user?.hostProfile?.nationalIdentityPhotoBackUrl;
    const license =
      !!user?.renterProfile?.driverLicenseFrontImageUrl &&
      !!user?.renterProfile?.driverLicenseBackImageUrl;

    return {
      phone: Boolean(phone),
      address: Boolean(address),
      renterProfilePhoto: Boolean(renterProfilePhoto),
      hostProfilePhoto: Boolean(hostProfilePhoto),
      bankInfo: Boolean(bankInfo),
      hostProfileInfo: Boolean(hostProfileInfo),
      identity: Boolean(identity),
      license: Boolean(license),
      licenseStatus: user?.renterProfile?.licenseStatus || null,
      identityStatus: user?.hostProfile?.identityStatus || null,
      licenseRejectReason: user?.renterProfile?.licenseRejectReason || null,
      identityRejectReason: user?.hostProfile?.identityRejectReason || null,
    };
  }
}