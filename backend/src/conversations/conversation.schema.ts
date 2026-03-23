import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Types } from "mongoose";

@Schema({ timestamps: true })
export class Conversation {
  @Prop({ enum: ['direct', 'group'], default: 'direct' })
  type: string;

  @Prop()
  name?: string;

  @Prop({ type: [Types.ObjectId], ref: 'User' })
  participants: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export const ConversationSchema =
  SchemaFactory.createForClass(Conversation);