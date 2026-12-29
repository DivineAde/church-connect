import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

const Trimmed = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
const Lowercased = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

export class EmailDto {
  @Lowercased()
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254)
  email: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @MinLength(1, { message: 'Enter your password' })
  @MaxLength(128)
  password: string;
}

export class RegisterDto extends EmailDto {
  @Trimmed()
  @IsString()
  @MinLength(2, { message: 'Enter your full name' })
  @MaxLength(100)
  name: string;

  @IsString()
  @MinLength(12, { message: 'Use at least 12 characters' })
  @MaxLength(128)
  password: string;
}

export class TokenDto {
  @IsString()
  @MaxLength(100)
  token: string;
}

export class ResetPasswordDto extends TokenDto {
  @IsString()
  @MinLength(12, { message: 'Use at least 12 characters' })
  @MaxLength(128)
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @MaxLength(128)
  currentPassword: string;

  @IsString()
  @MinLength(12, { message: 'Use at least 12 characters' })
  @MaxLength(128)
  newPassword: string;
}
