import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const user = new this.userModel(createUserDto);
    return user.save();
  }

  async findByEmail(email: string) {
    const user = await this.userModel.findOne({ email });
    return user;
  }

  async findById(id: string) {
    const user = await this.userModel.findById(id).select('-password');
    return user;
  }

  async searchByName(name: string, limit = 10) {
    const trimmed = name.trim();
    if (!trimmed) return [];

    // Case-insensitive substring match on the user `name`.
    const regex = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    return this.userModel
      .find({ name: regex })
      .select("_id name avatar")
      .limit(limit);
  }

  async findByIds(ids: string[]) {
    const uniqueIds = Array.from(new Set(ids.map((id) => String(id).trim()))).filter(Boolean);
    if (uniqueIds.length === 0) return [];

    return this.userModel
      .find({ _id: { $in: uniqueIds } })
      .select("_id name avatar");
  }
}
