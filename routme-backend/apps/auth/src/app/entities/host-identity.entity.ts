import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { HostProfile } from "./host.entity";

@Entity()
export class HostIdentity {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => HostProfile, { onDelete: 'CASCADE' })
  @JoinColumn()
  hostProfile!: HostProfile;

  @Column({ nullable: true, select: false })
  nationalIdentityNumber!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoFrontUrl!: string;

  @Column({ nullable: true })
  nationalIdentityPhotoBackUrl!: string;
}