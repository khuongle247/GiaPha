import { IsString, MaxLength, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMilestoneDto {
  @Type(() => Date)
  @IsDate()
  date: Date;

  @IsString()
  @MaxLength(500)
  event: string;

  @IsString()
  @MaxLength(50)
  icon: string;
}
