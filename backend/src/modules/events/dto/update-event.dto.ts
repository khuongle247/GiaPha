import { 
  IsString, 
  IsOptional, 
  IsEnum, 
  IsDate, 
  MaxLength 
} from 'class-validator';
import { Type } from 'class-transformer';
import { EventType } from '@prisma/client';

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsEnum(EventType)
  eventType?: EventType;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  customType?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  eventDate?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;
}
