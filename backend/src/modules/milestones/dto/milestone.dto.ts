import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const MILESTONE_ICONS = ['Star', 'Heart', 'Users', 'Calendar'] as const;

export class CreateMilestoneDto {
  @IsDateString({}, { message: 'Ngày cột mốc không hợp lệ' })
  date!: string;

  @IsString({ message: 'Thiếu nội dung cột mốc' })
  @MinLength(2, { message: 'Nội dung quá ngắn' })
  @MaxLength(300)
  event!: string;

  @IsIn(MILESTONE_ICONS, { message: 'Icon không hợp lệ' })
  icon!: 'Star' | 'Heart' | 'Users' | 'Calendar';
}

export class UpdateMilestoneDto {
  @IsOptional()
  @IsDateString({}, { message: 'Ngày cột mốc không hợp lệ' })
  date?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  event?: string;

  @IsOptional()
  @IsIn(MILESTONE_ICONS)
  icon?: 'Star' | 'Heart' | 'Users' | 'Calendar';
}