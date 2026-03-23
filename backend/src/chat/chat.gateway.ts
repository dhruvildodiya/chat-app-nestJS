
import { JwtService } from '@nestjs/jwt';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from 'src/messages/messages.service';

@WebSocketGateway({

  cors: true,

})
export class ChatGateway {
  @WebSocketServer()
  server: Server;


  constructor(
    private jwtService: JwtService,
    private messagesService: MessagesService,
  ) { }
  handleConnection(client: Socket) {

    try {
      const token = client.handshake.query.token as string;
      const payload = this.jwtService.verify(token)
      client.data.user = payload;
      console.log('User connected:', client.id);
    } catch (error) {
      client.disconnect()
    }
  }

  @SubscribeMessage('join_room')
  joinRoom(
    @MessageBody() data,
    @ConnectedSocket() client: Socket,
  ) {
    client.join(data.conversationId);
  }

  @SubscribeMessage('send_message')
  async sendMessage(
    @MessageBody() data,
    @ConnectedSocket() client: Socket,
  ) {
    const message =
      await this.messagesService.createMessage(
        data.senderId,
        data,
      );
    this.server
      .to(data.conversationId)
      .emit('new_message', message);
  }

  @SubscribeMessage('test')
  handleTest(@MessageBody() data) {
    console.log("TEST EVENT:", data);
  }
}

