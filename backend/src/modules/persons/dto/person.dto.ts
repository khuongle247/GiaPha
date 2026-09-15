import {
  IsOptional,
  IsString,
  IsIn,
  IsDateString,
  MaxLength,
  MinLength,
  IsArray,
  IsBoolean,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class CreatePersonDto {
  /** Gắn 1 cha/mẹ khi thêm mới (tương thích ngược) */
  @IsOptional()
  @IsString()
  parentId?: string;

  /** Gắn 1 hoặc nhiều cha/mẹ khi thêm mới (hỗ trợ đa cha mẹ / cha và mẹ) */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  parentIds?: string[];

  /** Đời thứ mấy (thế hệ) - nếu không truyền sẽ tự động tính từ cha/mẹ */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  generation?: number;

  /** Thứ tự sinh trong nhóm anh/chị/em (ví dụ: con thứ 1, 2, 3...) */
  @IsOptional()
  @IsInt({ message: 'Thứ tự sinh phải là số nguyên' })
  @Min(1, { message: 'Thứ tự sinh phải từ 1 trở lên' })
  @Max(100, { message: 'Thứ tự sinh không vượt quá 100' })
  birthOrder?: number | null;

  /** Gắn quan hệ vợ/chồng với một nhân vật có sẵn */
  @IsOptional()
  @IsString()
  spouseId?: string;

  /** Tình trạng hôn nhân với spouseId */
  @IsOptional()
  @IsIn(['MARRIED', 'DIVORCED', 'WIDOWED'])
  spouseStatus?: 'MARRIED' | 'DIVORCED' | 'WIDOWED';

  /** Ngày kết hôn */
  @IsOptional()
  @IsDateString({}, { message: 'Ngày kết hôn không hợp lệ' })
  marriedDate?: string | null;

  /** Gán nhân vật mới tạo này làm hồ sơ cho chính tài khoản đang đăng nhập */
  @IsOptional()
  @IsBoolean()
  claimForMe?: boolean;

  @IsString({ message: 'Thiếu tên' })
  @MinLength(1)
  @MaxLength(60)
  firstName: string; // tên đệm + tên

  @IsOptional()
  @IsString()
  @MaxLength(40)
  lastName?: string; // để trống sẽ mặc định theo họ của gia phả

  @IsOptional()
  @IsIn(['MALE', 'FEMALE', 'OTHER'])
  gender?: 'MALE' | 'FEMALE' | 'OTHER';

  @IsOptional()
  @IsDateString({}, { message: 'Ngày sinh không hợp lệ' })
  birthDate?: string | null;

  @IsOptional()
  @IsDateString({}, { message: 'Ngày mất không hợp lệ' })
  deathDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string | null;

  @IsOptional()
  @IsString()
  avatar?: string;
}

export class UpdatePersonDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  lastName?: string | null;

  @IsOptional()
  @IsIn(['MALE', 'FEMALE', 'OTHER'])
  gender?: 'MALE' | 'FEMALE' | 'OTHER';

  /** Đời thứ mấy (thế hệ) */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  generation?: number;

  /** Thứ tự sinh trong nhóm anh/chị/em (ví dụ: con thứ 1, 2, 3...) */
  @IsOptional()
  @IsInt({ message: 'Thứ tự sinh phải là số nguyên' })
  @Min(1, { message: 'Thứ tự sinh phải từ 1 trở lên' })
  @Max(100, { message: 'Thứ tự sinh không vượt quá 100' })
  birthOrder?: number | null;

  /** Cập nhật danh sách cha/mẹ của nhân vật (Authoritative Desired Parent Set) */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  parentIds?: string[];

  @IsOptional()
  @IsDateString({}, { message: 'Ngày sinh không hợp lệ' })
  birthDate?: string | null;

  @IsOptional()
  @IsDateString({}, { message: 'Ngày mất không hợp lệ' })
  deathDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string | null;

  @IsOptional()
  @IsString()
  avatar?: string;
}