import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { BiometricsService } from '../biometrics/biometrics.service';
import { RegisterDto, LoginDto, EnrollFingerprintDto, FingerprintLoginDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly biometricsService: BiometricsService,
    private readonly jwtService: JwtService,
  ) {}

  private signToken(userId: string, email: string) {
    return this.jwtService.sign({ sub: userId, email });
  }

  async register(dto: RegisterDto) {
    const user = await this.usersService.create(dto);
    return {
      message: 'Registration successful',
      user: { id: user.id, fullName: user.fullName, email: user.email },
    };
  }

  // Fallback / first-time path - password login. Also used the very first
  // time, before a fingerprint has been enrolled at the scanner.
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) throw new UnauthorizedException('Invalid credentials');

    const fingerprintEnrolled = await this.biometricsService.isEnrolled(user.id);

    return {
      accessToken: this.signToken(user.id, user.email),
      user: { id: user.id, fullName: user.fullName, email: user.email },
      fingerprintEnrolled,
    };
  }

  // Step 1 of fingerprint setup: must be called right after a password
  // login, with a template captured at the scanner.
  async enrollFingerprint(userId: string, dto: EnrollFingerprintDto) {
    await this.biometricsService.enroll(userId, dto.template);
    return { message: 'Fingerprint enrolled successfully' };
  }

  // Step 2: everyday login. The web app calls this with a fresh template
  // captured at the scanner for the email entered/selected at the kiosk.
  async fingerprintLogin(dto: FingerprintLoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    await this.biometricsService.verify(user.id, dto.template);

    return {
      accessToken: this.signToken(user.id, user.email),
      user: { id: user.id, fullName: user.fullName, email: user.email },
    };
  }
}
