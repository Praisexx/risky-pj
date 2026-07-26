import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User } from './users/user.entity';
import { FingerprintEnrollment } from './biometrics/fingerprint-enrollment.entity';
import { Course } from './courses/course.entity';
import { UsersModule } from './users/users.module';
import { BiometricsModule } from './biometrics/biometrics.module';
import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'fingerprint_elearning.sqlite',
      entities: [User, FingerprintEnrollment, Course],
      synchronize: true, // fine for a school project; use migrations in production
    }),
    UsersModule,
    BiometricsModule,
    AuthModule,
    CoursesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
