import {
  IsOptional,
  IsString,
  IsIn,
  IsBoolean,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateFamilyTreeDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  surname?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsOptional()
  @IsString()
  coverImage?: string | null;

  @IsOptional()
  @IsIn(['PRIVATE', 'FAMILY_ONLY', 'PUBLIC'])
  privacy?: 'PRIVATE' | 'FAMILY_ONLY' | 'PUBLIC';
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsBoolean({ message: 'hideLivingDetails phải là boolean' })
  hideLivingDetails?: boolean;

  @IsOptional()
  @IsBoolean()
  editorScopeOwnBranch?: boolean;
}

export class TransferOwnershipDto {
  @IsString({ message: 'Thiếu userId người nhận quyền' })
  newOwnerUserId!: string;
}