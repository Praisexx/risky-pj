import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async create(data: {
    fullName: string;
    matricNumber: string;
    email: string;
    password: string;
  }): Promise<User> {
    const existing = await this.usersRepo.findOne({
      where: [{ email: data.email }, { matricNumber: data.matricNumber }],
    });
    if (existing) {
      throw new ConflictException(
        'A user with this email or matric number already exists',
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = this.usersRepo.create({
      fullName: data.fullName,
      matricNumber: data.matricNumber,
      email: data.email,
      passwordHash,
    });
    return this.usersRepo.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
