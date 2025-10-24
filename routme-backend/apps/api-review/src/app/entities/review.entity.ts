import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
  } from 'typeorm';
  
  @Entity()
  export class Review {
    @PrimaryGeneratedColumn()
    id!: number;
  
    @Column()
    bookingId!: string;
  
    @Column()
    renterId!: number;
  
    @Column()
    hostId!: number;

    @Column()
    hostFullName!: string;

    @Column()
    hostEmail!: string;

    @Column()
    renterFullName!: string;

    @Column()
    renterEmail!: string;
  
    @Column({ type: 'int' })
    rating!: number;
  
    @Column({ type: 'text', nullable: true })
    comment?: string;
  
    @CreateDateColumn()
    createdAt!: Date;
  }