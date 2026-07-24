import { IsOptional, IsString, MaxLength, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateMilestoneDto {
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  event?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;
}
