import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const EVENT_TYPES = ['FAMILY_MEETING', 'MEMORIAL', 'CELEBRATION', 'OTHER'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export class CreateEventDto {
  @IsString({ message: 'Thiếu tiêu đề' })
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsDateString({}, { message: 'Ngày diễn ra không hợp lệ' })
  eventDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsIn(EVENT_TYPES, { message: 'Loại sự kiện không hợp lệ' })
  eventType?: EventType;

  /** Bắt buộc khi eventType = OTHER */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  customType?: string;
}

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsDateString({})
  eventDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsIn(EVENT_TYPES)
  eventType?: EventType;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  customType?: string;
}

export class CreateNewsDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsString({ message: 'Thiếu nội dung' })
  @MinLength(1, { message: 'Nội dung không được để trống' })
  @MaxLength(20000)
  content!: string;

  /** Ảnh bìa dạng dataURL (base64) hoặc URL */
  @IsOptional()
  @IsString()
  coverImage?: string;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class UpdateNewsDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20000)
  content?: string;

  @IsOptional()
  @IsString()
  coverImage?: string | null;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class CreateCommentDto {
  @IsString({ message: 'Thiếu nội dung bình luận' })
  @MinLength(1, { message: 'Nội dung bình luận không được để trống' })
  @MaxLength(2000, { message: 'Nội dung bình luận tối đa 2000 ký tự' })
  content!: string;

  @IsOptional()
  @IsString()
  parentId?: string;
}

export const REACTION_TYPES = [
  'LIKE',
  'HEART',
  'CARE',
  'HAHA',
  'WOW',
  'SAD',
  'ANGRY',
] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export class ToggleLikeDto {
  @IsOptional()
  @IsString()
  @IsIn(REACTION_TYPES, { message: 'Loại cảm xúc không hợp lệ' })
  type?: ReactionType;
}
