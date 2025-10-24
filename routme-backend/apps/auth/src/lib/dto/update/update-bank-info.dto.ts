import { IsString } from "class-validator";

export class UpdateBankInfoDto {
    @IsString()
    bankAccountName!: string;
  
    @IsString()
    bankAccountIban!: string;
  }