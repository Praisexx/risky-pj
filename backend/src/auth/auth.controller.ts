import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, EnrollFingerprintDto, FingerprintLoginDto } from './dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Requires a normal password-based JWT first (student must prove identity
  // once with a password before enrolling a fingerprint at the scanner).
  @UseGuards(JwtAuthGuard)
  @Post('fingerprint/enroll')
  enrollFingerprint(@Req() req: any, @Body() dto: EnrollFingerprintDto) {
    return this.authService.enrollFingerprint(req.user.userId, dto);
  }

  @Post('fingerprint-login')
  fingerprintLogin(@Body() dto: FingerprintLoginDto) {
    return this.authService.fingerprintLogin(dto);
  }
}
