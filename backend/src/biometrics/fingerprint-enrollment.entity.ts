import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

// Stores the enrolled fingerprint template for a student, captured once at
// an external USB scanner (DigitalPersona U.are.U 4500) during enrollment.
//
// Two storage columns, depending on SCANNER_MODE:
//  - `templateHash`: mock mode. The mock scanner returns a deterministic
//    string, so we store a one-way bcrypt hash and exact-match against it.
//  - `template`: libfprint mode. Real fingerprints are never byte-identical
//    between scans, so matching happens on the device via libfprint. That
//    requires the actual serialized print (base64) back at login time — a
//    one-way hash cannot be used for biometric matching. Protect this column
//    accordingly (it is a fingerprint minutiae template, never a raw image).
// Exactly one of the two is set per enrollment.
@Entity('fingerprint_enrollments')
export class FingerprintEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({ type: 'text', nullable: true })
  templateHash: string | null; // mock mode: bcrypt hash of the enrolled template

  @Column({ type: 'text', nullable: true })
  template: string | null; // libfprint mode: base64 serialized FpPrint

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn()
  enrolledAt: Date;
}
