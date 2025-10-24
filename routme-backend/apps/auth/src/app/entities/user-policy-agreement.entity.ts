import { Entity, JoinColumn, PrimaryGeneratedColumn, ManyToOne, Column } from "typeorm";
import { PolicyVersion } from "./policy-version.entity";
import { User } from "./user.entity";

@Entity()
export class UserPolicyAgreement {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' }) // ✅ manuel FK alanı tanımı
  user!: User;

  @Column()
  userId!: number; // ✅ foreign key primitive

  @ManyToOne(() => PolicyVersion)
  @JoinColumn({ name: 'policyVersionId' }) // ✅ FK adı netleşti
  policy!: PolicyVersion;

  @Column()
  policyVersionId!: number;

  @Column({ type: 'timestamp' })
  agreedAt!: Date;
}