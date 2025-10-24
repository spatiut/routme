import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { RenterProfile } from '../entities/renter.entity';
import { HostProfile } from '../entities/host.entity';
import { UpdatePhoneDto } from '../../lib/dto/update/update-phone.dto';
import { UpdateAddressDto } from '../../lib/dto/update/update-address.dto';
import { UpdateBankInfoDto } from '../../lib/dto/update/update-bank-info.dto';
import { LicenseStatus } from '../../lib/enum/licence-status.enum';
import { IdentityStatus } from '../../lib/enum/identity-status.enum';
import { v2 as cloudinary } from 'cloudinary';
import '../../lib/cloudinary.config';


@Injectable()
export class UserProfileService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(RenterProfile) private readonly renterProfileRepo: Repository<RenterProfile>,
    @InjectRepository(HostProfile) private readonly hostProfileRepo: Repository<HostProfile>,
  ) {}

  async updatePhone(userId: number, dto: UpdatePhoneDto) {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');
  
    user.phoneNumber = dto.phoneNumber;
    await this.userRepo.save(user);
  
    return { phoneNumber: user.phoneNumber };
  }

  async updateAddress(userId: number, dto: UpdateAddressDto) {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');
  
    if (dto.country) user.country = dto.country;
    if (dto.city) user.city = dto.city;
    if (dto.district) user.district = dto.district;
    if (dto.fullAddress) user.fullAddress = dto.fullAddress;
    if (dto.postalCode) user.postalCode = dto.postalCode;
  
    await this.userRepo.save(user);
  
    return {
      country: user.country,
      city: user.city,
      district: user.district,
      fullAddress: user.fullAddress,
      postalCode: user.postalCode,
    };
  }

  async updateHostProfileBasicInfo(userId: number, hostName: string, file: { buffer: Buffer }) {
    const user = await this.userRepo.findOne({ where: { id: userId }, relations: ['hostProfile'] });
    if (!user?.hostProfile) throw new BadRequestException('Host profili bulunamadı.');
  
    const upload = await this.uploadToCloudinary(file);
  
    user.hostProfile.hostName = hostName;
    user.hostProfile.profilePhotoUrl = upload.secure_url;
  
    await this.hostProfileRepo.save(user.hostProfile);
    await this.checkAndMarkHostComplete(userId);
  
    return {
      hostName: user.hostProfile.hostName,
      profilePhotoUrl: user.hostProfile.profilePhotoUrl,
    };
  }

  async updateBankInfo(userId: number, dto: UpdateBankInfoDto) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['hostProfile'],
    });
  
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');
    if (!user.hostProfile) throw new BadRequestException('Önce host profili oluşturulmalı.');
  
    if (dto.bankAccountName) user.hostProfile.bankAccountName = dto.bankAccountName;
    if (dto.bankAccountIban) user.hostProfile.bankAccountIban = dto.bankAccountIban;

    user.hostProfile.isBankInfoFilled = true;
  
    await this.hostProfileRepo.save(user.hostProfile);
    await this.checkAndMarkHostComplete(userId);
    return {
      bankAccountName: user.hostProfile.bankAccountName,
      bankAccountIban: user.hostProfile.bankAccountIban,
    };
  }

  async updateRenterProfilePhoto(userId: number, file: { buffer: Buffer }) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['renterProfile'],
    });
  
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
  
    if (!user.renterProfile) {
      throw new BadRequestException('Önce renter profili oluşturulmalı.');
    }
  
    const upload = await this.uploadToCloudinary(file);
  
    user.renterProfile.profilePhotoUrl = upload.secure_url;
    await this.renterProfileRepo.save(user.renterProfile);
    await this.checkAndMarkRenterComplete(userId);
  
    return { profilePhotoUrl: upload.secure_url };
  }

  async updateHostProfilePhoto(userId: number, file: { buffer: Buffer }) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['hostProfile'],
    });
  
    if (!user || !user.hostProfile) {
      throw new NotFoundException('Host profili bulunamadı.');
    }
  
    const upload = await this.uploadToCloudinary(file);
  
    user.hostProfile.profilePhotoUrl = upload.secure_url;
    user.hostProfile.profilePhotoId = upload.public_id;
  
    await this.hostProfileRepo.save(user.hostProfile);
  
    return { profilePhotoUrl: upload.secure_url };
  }

  async submitDriverLicense(userId: number, frontFile: { buffer: Buffer }, backFile: { buffer: Buffer }) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['renterProfile'],
    });
  
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
  
    if (!user.renterProfile) {
      const renterProfile = this.renterProfileRepo.create({
        id: user.id,
        user: user,
      });
    
      user.renterProfile = await this.renterProfileRepo.save(renterProfile);
    }
  
    const frontUpload = await this.uploadToCloudinary(frontFile);
    const backUpload = await this.uploadToCloudinary(backFile);
  
    user.renterProfile.driverLicenseFrontImageUrl = frontUpload.secure_url;
    user.renterProfile.driverLicenseBackImageUrl = backUpload.secure_url;
    user.renterProfile.driverLicenseFrontId = frontUpload.public_id;
    user.renterProfile.driverLicenseBackId = backUpload.public_id;
    user.renterProfile.licenseStatus = LicenseStatus.PENDING;
  
    await this.renterProfileRepo.save(user.renterProfile);
    await this.checkAndMarkRenterComplete(userId);
  
    return { message: '📤 Ehliyet belgeleri yüklendi, onay bekleniyor.' };
  }

  async submitIdentity(userId: number, frontFile: { buffer: Buffer }, backFile: { buffer: Buffer }) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['hostProfile'],
    });
  
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
  
    if (!user.hostProfile) {
      const hostProfile = this.hostProfileRepo.create({
        id: user.id,
        user: user,
      });
      user.hostProfile = await this.hostProfileRepo.save(hostProfile);
    }
  
    const frontUpload = await this.uploadToCloudinary(frontFile);
    const backUpload = await this.uploadToCloudinary(backFile);
  
    user.hostProfile.nationalIdentityPhotoFrontUrl = frontUpload.secure_url;
    user.hostProfile.nationalIdentityPhotoFrontId = frontUpload.public_id;
    user.hostProfile.nationalIdentityPhotoBackUrl = backUpload.secure_url;
    user.hostProfile.nationalIdentityPhotoBackId = backUpload.public_id;
    user.hostProfile.identityStatus = IdentityStatus.PENDING;
  
    await this.hostProfileRepo.save(user.hostProfile);
  
    return { message: '📤 Kimlik görselleri yüklendi, onay bekleniyor.' };
  }

  private async uploadToCloudinary(file: { buffer: Buffer }): Promise<{ secure_url: string; public_id: string }> {
    if (!file?.buffer || file.buffer.length === 0) {
      console.error('❌ Cloudinary HATASI: buffer boş veya undefined');
      throw new BadRequestException('Yüklenen dosya boş.');
    }

    console.log('📤 Cloudinary buffer size:', file.buffer.length);
  
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          folder: 'styate/identity',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            console.error('❌ Cloudinary upload error:', error);
            return reject(error || new Error('Cloudinary upload failed'));
          }
  
          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        },
      ).end(file.buffer);
    });
  }

  private isRenterProfileComplete(user: User): boolean {
    const renter = user.renterProfile;
    return !!(
      user.phoneNumber &&
      user.dateOfBirth &&
      user.country &&
      user.city &&
      user.district &&
      user.fullAddress &&
      user.postalCode &&
      user.gender &&
      renter?.profilePhotoUrl &&
      renter?.driverLicenseNumber &&
      renter?.driverLicenseFrontImageUrl &&
      renter?.driverLicenseBackImageUrl &&
      renter?.nationalIdentityNumber &&
      renter?.driverLicenseIssueDate &&
      renter?.isDriverLicenseVerified
    );
  }

  private isHostProfileComplete(user: User): boolean {
    const host = user.hostProfile;
    return !!(
      user.phoneNumber &&
      user.dateOfBirth &&
      user.country &&
      user.city &&
      user.district &&
      user.fullAddress &&
      user.postalCode &&
      user.gender &&
      host?.hostName &&
      host?.profilePhotoUrl &&
      host?.bankAccountName &&
      host?.bankAccountIban &&
      host?.identitySerialNumber &&
      host?.nationalIdentityNumber &&
      host?.nationalIdentityPhotoFrontUrl &&
      host?.nationalIdentityPhotoBackUrl
    );
  }

  async checkAndMarkRenterComplete(userId: number) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['renterProfile'],
    });
  
    if (!user) return;
  
    if (this.isRenterProfileComplete(user) && !user.isRenter) {
      user.isRenter = true;
      await this.userRepo.save(user);
    }
  }

  async checkAndMarkHostComplete(userId: number) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['hostProfile'],
    });
  
    if (!user) return;
  
    if (this.isHostProfileComplete(user) && !user.isHost) {
      user.isHost = true;
      await this.userRepo.save(user);
    }
  }
}