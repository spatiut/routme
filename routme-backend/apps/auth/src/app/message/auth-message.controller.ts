import { Controller, ForbiddenException, NotFoundException } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { Repository } from 'typeorm';
import { HostProfile } from '../entities/host.entity';
import { AdminLoginDto } from '../../lib/dto/admin/admin-login.dto';
import { LicenseStatus } from '../../lib/enum/licence-status.enum';
import { RenterProfile } from '../entities/renter.entity';
import { IdentityStatus } from '../../lib/enum/identity-status.enum';
import * as bcrypt from 'bcrypt';
import { BadRequestException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { ApproveDriverLicenseDto } from '../../lib/dto/admin/approve-driver-licence.dto';
import { ApproveIdentityDto } from '../../lib/dto/admin/approve-identity.dto';
import { createAccessToken } from '../../lib/jwt/jwt-payload.util';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '../../lib/logger/logger.service';
import { RpcException } from '@nestjs/microservices';

@Controller()
export class AuthMessageController {
    constructor(
        @InjectRepository(User)
        private readonly userRepo: Repository<User>,
        @InjectRepository(HostProfile)
        private readonly hostProfileRepo: Repository<HostProfile>,
        @InjectRepository(RenterProfile)
        private readonly renterProfileRepo: Repository<RenterProfile>,
        private readonly configService: ConfigService,
        private readonly logger: LoggerService,
    ) {}

    @MessagePattern({ cmd: 'auth:get-renter-brief' })
    async getRenterBrief(userId: number) {
    const user = await this.userRepo
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.renterProfile', 'renterProfile')
        .where('user.id = :id', { id: userId })
        .select([
        'user.firstName',
        'user.lastName',
        'user.email',
        'user.phoneNumber', // ✅ eklendi
        'renterProfile.profilePhotoUrl',
        ])
        .getOne();

        if (!user) throw new RpcException(new NotFoundException('Kullanıcı bulunamadı.'));

    return {
        fullName: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phoneNumber: user.phoneNumber, // ✅ eklendi
        profilePhotoUrl: user.renterProfile?.profilePhotoUrl || null,
    };
    }

    @MessagePattern({ cmd: 'auth:get-host-brief' })
        async getHostBrief(userId: number) {
        const user = await this.userRepo
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.hostProfile', 'hostProfile')
            .where('user.id = :id', { id: userId })
            .select([
            'user.firstName',
            'user.lastName',
            'user.email',
            'user.phoneNumber',
            'hostProfile.profilePhotoUrl',
            'hostProfile.hostName',
            ])
            .getOne();

        if (!user) throw new RpcException(new NotFoundException('Kullanıcı bulunamadı.'));

        return {
            fullName: `${user.firstName} ${user.lastName}`,
            email: user.email,
            phoneNumber: user.phoneNumber,
            profilePhotoUrl: user.hostProfile?.profilePhotoUrl || null,
            hostName: user.hostProfile?.hostName || null,
        };
    }

    @MessagePattern({ cmd: 'auth:get-host-public' })
    async getHostPublic(userId: number) {
    const user = await this.userRepo
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.hostProfile', 'hostProfile')
        .where('user.id = :id', { id: userId })
        .select([
        'user.id', // 🔥 Bunu mutlaka dahil et
        'hostProfile.hostName',
        'hostProfile.profilePhotoUrl',
        ])
        .getOne();

    if (!user?.hostProfile) return null;

    return {
        hostName: user.hostProfile.hostName,
        profilePhotoUrl: user.hostProfile.profilePhotoUrl || null,
    };
    }

    @MessagePattern('auth:get-user-public')
    async getUserPublicInfo(
    @Payload() data: { userId: number },
    ): Promise<{ name: string; profilePhotoUrl: string } | null> {
    this.logger.log(`👥 TCP auth:get-user-public | userId=${data.userId}`);

    if (!data.userId) {
        throw new RpcException(new BadRequestException('userId zorunludur.'));
    }

    const user = await this.userRepo.findOne({
        where: { id: data.userId },
        relations: ['renterProfile', 'hostProfile'],
    });

    if (!user) {
        return null;
    }

    // Öncelik: host → sonra renter
    if (user.hostProfile) {
        return {
        name: user.hostProfile.hostName,
        profilePhotoUrl: user.hostProfile.profilePhotoUrl,
        };
    }

    if (user.renterProfile) {
        return {
        name: user.firstName,
        profilePhotoUrl: user.renterProfile.profilePhotoUrl,
        };
    }

    return null;
    }

    @MessagePattern({ cmd: 'auth:add-to-host-earning' })
    async addToHostEarning(data: { hostId: number; amount: number }) {
    const host = await this.hostProfileRepo.findOne({ where: { id: data.hostId } });

    if (!host) throw new RpcException(new NotFoundException('Host profili bulunamadı.'));

    host.totalEarnings += data.amount;
    await this.hostProfileRepo.save(host);

    return { success: true };
    }

    @MessagePattern('auth:validate-user')
    async validateUser(@Payload() dto: AdminLoginDto) {
        this.logger.log(`Giriş işlemi başladı - Email: ${dto.email}`);
    
      const user = await this.userRepo.findOne({ where: { email: dto.email } });
      if (!user) {
        console.warn('❌ Kullanıcı bulunamadı:', dto.email);
        throw new RpcException(new NotFoundException('Kullanıcı bulunamadı.'));
      }
    
      const isMatch = await bcrypt.compare(dto.password, user.password);
      if (!isMatch) {
        console.warn('❌ Şifre uyuşmadı:', dto.email);
        throw new RpcException(new NotFoundException('Şifre yanlış.'));
      }
    
      return { id: user.id, email: user.email, role: user.role };
    }

    @MessagePattern('auth:get-admin-profile')
    async getAdminProfile(@Payload() data: { id: number }) {
    const user = await this.userRepo.findOne({
        where: { id: data.id },
    });

    if (!user) throw new RpcException(new NotFoundException('Kullanıcı bulunamadı.'));

    if (user.role !== 'admin' && user.role !== 'superadmin') {
        throw new ForbiddenException('Admin yetkisi yok');
      }

    return {
        id: user.id,
        email: user.email,
        role: user.role,
    };
    }

    @MessagePattern('auth:create-token')
    async createToken(@Payload() data: {
      user: { id: number; email: string; role: string },
      ipAddress?: string,
      userAgent?: string,
      expiresIn?: string
    }) {
      const user = await this.userRepo.findOne({ where: { id: data.user.id } });
    
      if (!user) throw new RpcException(new NotFoundException('Kullanıcı bulunamadı.'));
    
      // Sadece access token üret → admin için refresh token gerekmiyor
      const accessToken = createAccessToken(user, this.configService, data.expiresIn || '30m');
    
      return accessToken;
    }

    @MessagePattern('auth:audit-log')
    async createAuditLog(@Payload() data: {
        userId: number;
        action: string;
        ipAddress: string;
        userAgent: string;
    }) {
        this.logger.log(`[AUDIT]: ${JSON.stringify(data)}`);
        return true;
    }

    @MessagePattern('admin:get-pending-identities')
    async getPendingIdentities() {
        const hosts = await this.hostProfileRepo.find({
        where: { identityStatus: IdentityStatus.PENDING },
        relations: ['user'],
        });

        return hosts.map((host) => ({
        id: host.id,
        user: {
            id: host.user.id,
            email: host.user.email,
            dateOfBirth: host.user.dateOfBirth,
            gender: host.user.gender,
        },
        nationalIdentityPhotoFrontUrl: host.nationalIdentityPhotoFrontUrl,
        nationalIdentityPhotoBackUrl: host.nationalIdentityPhotoBackUrl,
        missingFields: {
            dateOfBirth: !Boolean(host.user.dateOfBirth),
            gender: !Boolean(host.user.gender),
        },
        }));
    }

    @MessagePattern('admin:get-pending-driver-licenses')
    async getPendingDriverLicenses() {
        const renters = await this.renterProfileRepo.find({
        where: { licenseStatus: LicenseStatus.PENDING },
        relations: ['user'],
        });

        return renters.map((renter) => ({
        id: renter.id,
        user: {
            id: renter.user.id,
            email: renter.user.email,
            dateOfBirth: renter.user.dateOfBirth,
            gender: renter.user.gender,
        },
        driverLicenseFrontImageUrl: renter.driverLicenseFrontImageUrl,
        driverLicenseBackImageUrl: renter.driverLicenseBackImageUrl,
        missingFields: {
            dateOfBirth: !Boolean(renter.user.dateOfBirth),
            gender: !Boolean(renter.user.gender),
        },
        }));
    }

    @MessagePattern('admin:approve-identity')
    async approveIdentity(@Payload() data: { userId: number; dto: ApproveIdentityDto }) {
        const user = await this.userRepo.findOne({
        where: { id: data.userId },
        relations: ['hostProfile'],
        });

        if (!user || !user.hostProfile) {
        throw new RpcException(new NotFoundException('Kullanıcı veya host profili bulunamadı.'));
        }

        if (user.isIdentityVerified) {
        throw new RpcException(new BadRequestException('Kimlik zaten doğrulanmış.'));
        }

        user.hostProfile.identitySerialNumber = data.dto.identitySerialNumber;
        user.hostProfile.nationalIdentityNumber = data.dto.nationalIdentityNumber;

        if (data.dto.dateOfBirth) {
        user.dateOfBirth = new Date(data.dto.dateOfBirth);
        }

        if (data.dto.gender) {
        user.gender = data.dto.gender;
        }

        user.isIdentityVerified = true;
        user.hostProfile.identityStatus = IdentityStatus.APPROVED;

        await this.userRepo.save(user);

        return {
        email: user.email,
        name: user.firstName,
        };
    }

    @MessagePattern('admin:approve-driver-license')
    async approveDriverLicense(@Payload() data: { userId: number; dto: ApproveDriverLicenseDto }) {
        const user = await this.userRepo.findOne({
        where: { id: data.userId },
        relations: ['renterProfile'],
        });

        if (!user || !user.renterProfile) {
        throw new RpcException(new NotFoundException('Kullanıcı veya renter profili bulunamadı.'));
        }

        if (user.isLicenceVerified) {
        throw new RpcException(new BadRequestException('Ehliyet zaten doğrulanmış.'));
        }

        Object.assign(user.renterProfile, {
        driverLicenseNumber: data.dto.driverLicenseNumber,
        nationalIdentityNumber: data.dto.nationalIdentityNumber,
        driverLicenseIssueDate: new Date(data.dto.driverLicenseIssueDate),
        isDriverLicenseVerified: true,
        });

        user.dateOfBirth = new Date(data.dto.dateOfBirth);
        user.gender = data.dto.gender;
        user.isLicenceVerified = true;
        user.renterProfile.licenseStatus = LicenseStatus.APPROVED;

        await this.userRepo.save(user);

        return {
        email: user.email,
        name: user.firstName,
        };
    }

    @MessagePattern('admin:reject-identity')
    async rejectIdentity(@Payload() data: { userId: number; reason: string }) {
        const user = await this.userRepo.findOne({
        where: { id: data.userId },
        relations: ['hostProfile'],
        });

        if (!user || !user.hostProfile) {
        throw new RpcException(new NotFoundException('Kullanıcı veya host profili bulunamadı.'));
        }

        const frontId = user.hostProfile.nationalIdentityPhotoFrontId;
        const backId = user.hostProfile.nationalIdentityPhotoBackId;

        if (frontId) {
        await cloudinary.uploader.destroy(frontId);
        user.hostProfile.nationalIdentityPhotoFrontUrl = '';
        user.hostProfile.nationalIdentityPhotoFrontId = '';
        }

        if (backId) {
        await cloudinary.uploader.destroy(backId);
        user.hostProfile.nationalIdentityPhotoBackUrl = '';
        user.hostProfile.nationalIdentityPhotoBackId = '';
        }

        user.hostProfile.identityStatus = IdentityStatus.REJECTED;
        user.hostProfile.identityRejectReason = data.reason;

        await this.hostProfileRepo.save(user.hostProfile);

        return true;
    }

    @MessagePattern('admin:reject-driver-license')
    async rejectDriverLicense(@Payload() data: { userId: number; reason: string }) {
        const user = await this.userRepo.findOne({
        where: { id: data.userId },
        relations: ['renterProfile'],
        });

        if (!user || !user.renterProfile) {
        throw new RpcException(new NotFoundException('Kullanıcı veya renter profili bulunamadı.'));
        }

        const frontId = user.renterProfile.driverLicenseFrontId;
        const backId = user.renterProfile.driverLicenseBackId;

        if (frontId) {
        await cloudinary.uploader.destroy(frontId);
        user.renterProfile.driverLicenseFrontImageUrl = '';
        user.renterProfile.driverLicenseFrontId = '';
        }

        if (backId) {
        await cloudinary.uploader.destroy(backId);
        user.renterProfile.driverLicenseBackImageUrl = '';
        user.renterProfile.driverLicenseBackId = '';
        }

        user.renterProfile.licenseStatus = LicenseStatus.REJECTED;
        user.renterProfile.licenseRejectReason = data.reason;

        await this.renterProfileRepo.save(user.renterProfile);

        return true;
    }
}