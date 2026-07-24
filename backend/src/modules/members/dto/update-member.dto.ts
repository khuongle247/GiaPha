import { 
  IsString, 
  IsOptional, 
  IsEnum, 
  IsDate, 
  IsUUID, 
  MaxLength, 
  Matches,
  ValidateIf
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender } from '@prisma/client';

export class UpdateMemberDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  lastName?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  birthDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  deathDate?: Date;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(7000000)
  @ValidateIf((o) => typeof o.avatar === 'string' && o.avatar.startsWith('data:'))
  @Matches(/^data:image\/(jpeg|png|webp);base64,/, { 
    message: 'Ảnh đại diện phải là chuỗi Base64 hình ảnh hợp lệ (jpeg, png, webp) và không được vượt quá 5MB' 
  })
  avatar?: string;

  @IsOptional()
  @IsUUID('4')
  parentId?: string;
}
