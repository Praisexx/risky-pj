import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FingerprintEnrollment } from './fingerprint-enrollment.entity';
import { MatcherService } from './matcher.service';

@Injectable()
export class BiometricsService {
  constructor(
    @InjectRepository(FingerprintEnrollment)
    private readonly enrollmentsRepo: Repository<FingerprintEnrollment>,
    private readonly matcher: MatcherService,
  ) {}

  // Called once, right after a password login. In mock mode `template` is the
  // deterministic string the mock scanner produced. In libfprint mode there is
  // no client-supplied template — the reader is driven here and the live
  // enrollment cycle happens on the device via the helper.
  async enroll(userId: string, template?: string): Promise<FingerprintEnrollment> {
    const fields: Partial<FingerprintEnrollment> = { userId, active: true };

    if (this.matcher.mode === 'libfprint') {
      fields.template = await this.matcher.captureEnroll();
      fields.templateHash = null;
    } else {
      if (!template) {
        throw new BadRequestException('No fingerprint template provided');
      }
      fields.templateHash = await this.matcher.hash(template);
      fields.template = null;
    }

    let enrollment = await this.enrollmentsRepo.findOne({ where: { userId } });
    if (enrollment) {
      Object.assign(enrollment, fields);
    } else {
      enrollment = this.enrollmentsRepo.create(fields);
    }
    return this.enrollmentsRepo.save(enrollment);
  }

  async isEnrolled(userId: string): Promise<boolean> {
    const enrollment = await this.enrollmentsRepo.findOne({
      where: { userId, active: true },
    });
    return !!enrollment;
  }

  // Called on every fingerprint login attempt. In mock mode `liveTemplate` is
  // the freshly "captured" mock string. In libfprint mode the live capture and
  // comparison happen on the device via the helper, using the stored template.
  async verify(userId: string, liveTemplate?: string): Promise<void> {
    const enrollment = await this.enrollmentsRepo.findOne({
      where: { userId, active: true },
    });
    if (!enrollment) {
      throw new NotFoundException('No fingerprint enrolled for this student');
    }

    let matches: boolean;
    if (this.matcher.mode === 'libfprint') {
      if (!enrollment.template) {
        throw new UnauthorizedException(
          'This account was enrolled without the scanner. Please re-enroll your fingerprint.',
        );
      }
      matches = await this.matcher.verifyLive(enrollment.template);
    } else {
      if (!liveTemplate) {
        throw new UnauthorizedException('No fingerprint template provided');
      }
      if (!enrollment.templateHash) {
        throw new UnauthorizedException(
          'This account was enrolled with a real scanner. Switch to fingerprint mode to log in.',
        );
      }
      matches = await this.matcher.compareMock(liveTemplate, enrollment.templateHash);
    }

    if (!matches) {
      throw new UnauthorizedException('Fingerprint did not match');
    }
  }

  async revoke(userId: string): Promise<void> {
    const enrollment = await this.enrollmentsRepo.findOne({ where: { userId } });
    if (!enrollment) throw new NotFoundException('No enrollment found');
    enrollment.active = false;
    await this.enrollmentsRepo.save(enrollment);
  }
}
