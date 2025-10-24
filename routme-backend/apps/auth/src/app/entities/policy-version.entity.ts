import { Entity } from "typeorm";

import { PrimaryGeneratedColumn } from "typeorm";

import { Column, CreateDateColumn } from "typeorm";

@Entity()
export class PolicyVersion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  version!: string; // örnek: "v1.0.0"

  @Column({ type: 'text' })
  content!: string; // HTML veya düz metin

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}