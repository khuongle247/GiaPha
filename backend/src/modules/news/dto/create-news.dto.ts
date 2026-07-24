import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  MaxLength 
} from 'class-validator';

export class CreateNewsDto {
  @IsString()
  @MaxLength(150)
  title: string;

  @IsString()
  @MaxLength(20000)
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(7000000)
  coverImage?: string;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}
