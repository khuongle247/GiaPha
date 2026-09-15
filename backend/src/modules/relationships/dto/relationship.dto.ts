import {
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateRelationshipDto {
  @IsIn(['PARENT_CHILD', 'SPOUSE'])
  type!: 'PARENT_CHILD' | 'SPOUSE';

  // --- PARENT_CHILD ---
  @IsOptional()
  @IsIn(['BIOLOGICAL', 'ADOPTIVE', 'STEP'])
  parentKind?: 'BIOLOGICAL' | 'ADOPTIVE' | 'STEP';

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsUUID()
  childId?: string;

  // --- SPOUSE ---
  @IsOptional()
  @IsUUID()
  partnerAId?: string;

  @IsOptional()
  @IsUUID()
  partnerBId?: string;

  @IsOptional()
  @IsIn(['MARRIED', 'DIVORCED', 'WIDOWED'])
  spouseStatus?: 'MARRIED' | 'DIVORCED' | 'WIDOWED';

  @IsOptional()
  @IsISO8601({}, { message: 'Ngày kết hôn không hợp lệ' })
  marriedDate?: string | null;
}