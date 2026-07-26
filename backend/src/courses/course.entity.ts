import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column()
  code: string; // e.g. CSC 409

  @Column('text')
  description: string;

  @Column({ nullable: true })
  contentUrl: string; // link to PDF/video for the course material
}
