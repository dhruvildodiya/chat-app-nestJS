import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Message } from './message.schema';
import { ConversationsService } from 'src/conversations/conversations.service';
import { SendMessageDto } from './dto/send-message.dto';
import { Model } from 'mongoose';

@Injectable()
export class MessagesService {
    constructor(
        @InjectModel(Message.name)
        private messageModel: Model<Message>,
        private conversationsService: ConversationsService
    ) { }

    async createMessage(
        userId: string,
        dto: SendMessageDto
    ) {
        const conversation = await this.conversationsService.getConversationById(dto.conversationId);

        if (!conversation) {
            throw new NotFoundException({ message: "conversation not found" })
        }

        const isParticipant = conversation.participants.some(
            (participant) => participant.toString() === userId,
        );

        if (!isParticipant) {
            throw new ForbiddenException(
                'You are not part of this conversation',
            );
        }

        const message = new this.messageModel({
            conversationId: dto.conversationId,
            senderId: userId,
            content: dto.content,
        })

        return message.save();


    }

    async getConversationMessages(
        userId : string,
        conversationId : string,
        limit = 20,

    ){
         const conversation = await this.conversationsService.getConversationById(conversationId);

        if (!conversation) {
            throw new NotFoundException({ message: "conversation not found" })
        }

        const isParticipant = conversation.participants.some(
            (participant) => participant.toString() === userId,
        );

        if (!isParticipant) {
            throw new ForbiddenException(
                'You are not part of this conversation',
            );
        }

        return this.messageModel.find({conversationId}).sort({createdAt : -1}).limit(limit)

    }
}
