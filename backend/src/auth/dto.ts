import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsNotEmpty()
  fullName: string;

  @IsNotEmpty()
  matricNumber: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  password: string;
}

export class EnrollFingerprintDto {
  // Required in mock mode; omitted in libfprint mode, where the reader is
  // driven server-side and there is no client-supplied template.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  template?: string;
}

export class FingerprintLoginDto {
  @IsEmail()
  email: string;

  // Required in mock mode; omitted in libfprint mode (live capture is on-device).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  template?: string;
}
