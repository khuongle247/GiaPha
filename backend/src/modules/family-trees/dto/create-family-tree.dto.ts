import {
  IsOptional,
  IsString,
  IsIn,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateFamilyTreeDto {
  @IsString()
  @MinLength(2, { message: 'Tên gia phả quá ngắn' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  surname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(['PRIVATE', 'FAMILY_ONLY', 'PUBLIC'], { message: 'Chế độ riêng tư không hợp lệ' })
  privacy?: 'PRIVATE' | 'FAMILY_ONLY' | 'PUBLIC';

  @IsOptional()
  @IsString()
  coverImage?: string;
}