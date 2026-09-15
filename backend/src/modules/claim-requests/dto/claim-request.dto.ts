import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateClaimRequestDto {
  @IsString({ message: 'Thiếu mã nhân vật (personId)' })
  personId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Ghi chú không được vượt quá 500 ký tự' })
  note?: string;

  @IsOptional()
  @IsString()
  inviteCode?: string;
}
