import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ConversationsService } from './conversations.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('conversations')
@ApiBearerAuth()

@UseGuards(AuthGuard('jwt'))
@Controller('conversations')
export class ConversationsController {
  constructor(
    private conversationsService: ConversationsService
  ) { }
 
  @Post()
  create(
    @Req() req,
    @Body() dto: CreateConversationDto,
  ) {
    return this.conversationsService.createConversation(
      req.user.userId,
      dto,
    );
  }
  @Get()
  getMyConversations(@Req() req) {
    return this.conversationsService.getConversations(
      req.user.userId,
    );
  }

  @Get(':id')
  getConversation(@Param('id') id: string) {
    return this.conversationsService.getConversationById(id);
  }
}
