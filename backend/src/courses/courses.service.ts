import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from './course.entity';

@Injectable()
export class CoursesService implements OnModuleInit {
  constructor(
    @InjectRepository(Course)
    private readonly coursesRepo: Repository<Course>,
  ) {}

  // Seed a couple of demo courses on first run so the dashboard isn't empty.
  async onModuleInit() {
    const count = await this.coursesRepo.count();
    if (count === 0) {
      await this.coursesRepo.save([
        this.coursesRepo.create({
          title: 'Introduction to Computer Science',
          code: 'CSC 101',
          description: 'Foundations of computing, algorithms and problem solving.',
          contentUrl: 'https://example.edu/csc101/week1.pdf',
        }),
        this.coursesRepo.create({
          title: 'Mobile Application Development',
          code: 'CSC 409',
          description: 'Building cross-platform mobile apps with Flutter.',
          contentUrl: 'https://example.edu/csc409/week1.pdf',
        }),
        this.coursesRepo.create({
          title: 'Information Security',
          code: 'CYB 301',
          description: 'Authentication, cryptography and secure system design.',
          contentUrl: 'https://example.edu/cyb301/week1.pdf',
        }),
      ]);
    }
  }

  findAll(): Promise<Course[]> {
    return this.coursesRepo.find();
  }
}
