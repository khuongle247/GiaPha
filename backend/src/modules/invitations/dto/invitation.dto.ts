import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreateInvitationDto {
  /** Mời qua email hoặc để trống tạo link mời thuần */
  @IsOptional()
  @IsString()
  targetEmail?: string;

  @IsIn(['ADMIN', 'EDITOR', 'VIEWER'])
  role!: 'ADMIN' | 'EDITOR' | 'VIEWER';

  /** Gắn sẵn Person trên cây để nhận lời mời sẽ CLAIM chính node này */
  @IsOptional()
  @IsUUID()
  personId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  expiresInDays?: number;
}
