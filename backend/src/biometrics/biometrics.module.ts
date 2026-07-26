import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FingerprintEnrollment } from './fingerprint-enrollment.entity';
import { BiometricsService } from './biometrics.service';
import { MatcherService } from './matcher.service';

@Module({
  imports: [TypeOrmModule.forFeature([FingerprintEnrollment])],
  providers: [BiometricsService, MatcherService],
  exports: [BiometricsService],
})
export class BiometricsModule {}
