import { Column, CreateDateColumn, Entity, ManyToOne } from "typeorm";
import { PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
@Entity()
export class FavoriteVehicle {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.favorites)
  user!: User;
  
  @Column()
  vehicleId!: number; 

  @CreateDateColumn()
  createdAt!: Date;
}