import { IsMongoId, IsString } from "class-validator";

export class MessageEventDto {
  @IsMongoId()
  conversationId: string;

  @IsString()
  content: string;
}