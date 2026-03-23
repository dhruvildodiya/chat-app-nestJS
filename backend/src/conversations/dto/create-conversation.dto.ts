import { IsArray, IsOptional, IsString } from "class-validator";

export class CreateConversationDto {
  @IsArray()
  participants: string[];

  @IsOptional()
  @IsString()
  name?: string;
}