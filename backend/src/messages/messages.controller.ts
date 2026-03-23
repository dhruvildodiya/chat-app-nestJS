import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
@ApiTags('messages')
@Controller('messages')
@ApiBearerAuth()

@UseGuards(AuthGuard("jwt"))
export class MessagesController {

    constructor(private messagesService: MessagesService) {}

    @Post()
    sendMessage(
        @Req() req,
        @Body() dto: SendMessageDto,
    ) {
        return this.messagesService.createMessage(
            req.user.userId,
            dto
        )
    }

    @Get(':conversationId')
    getMessages(
        @Req() req,
        @Param('conversationId') conversationId: string,
    ) {
        return this.messagesService.getConversationMessages(req.user.userId, conversationId)
    }
}
