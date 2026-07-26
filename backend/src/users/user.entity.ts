import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { FingerprintEnrollment } from '../biometrics/fingerprint-enrollment.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fullName: string;

  @Column({ unique: true })
  matricNumber: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @OneToMany(() => FingerprintEnrollment, (enrollment) => enrollment.user)
  fingerprintEnrollments: FingerprintEnrollment[];

  @CreateDateColumn()
  createdAt: Date;
}
