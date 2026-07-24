import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  MaxLength 
} from 'class-validator';

export class UpdateNewsDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(7000000)
  coverImage?: string;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}
