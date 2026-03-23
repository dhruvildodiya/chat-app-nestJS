import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Conversation } from './conversation.schema';
import type { Model } from 'mongoose';
import { CreateConversationDto } from './dto/create-conversation.dto';

@Injectable()
export class ConversationsService {

    constructor(
        @InjectModel(Conversation.name)
        private conversationModel: Model<Conversation>
    ) { }
    async createConversation(userId: string, dto: CreateConversationDto) {

        const ifExist = await this.conversationModel.findOne({name : dto.name})
        if (ifExist) {
            throw new UnauthorizedException({message : "Conversation already exists"})
        }
        const conversation = new this.conversationModel({
            participants: [userId, ...dto.participants],
            type: dto.participants.length > 1 ? 'group' : 'direct',
            name: dto.name,
            createdBy: userId,

        });

        return conversation.save();

    }

    async getConversations(userId: string) {
        return this.conversationModel
            .find({ participants: userId })
            .sort({ updatedAt: -1 });
    }

    async getConversationById(id: string) {
        return this.conversationModel.findById(id);
    }

    async findDirectConversation(userId: string, targetUserId: string) {
        return this.conversationModel.findOne({
            type: 'direct',
            participants: { $all: [userId, targetUserId], $size: 2 },
        });
    }
}
