import ChatRoom from "./ChatRoom";

export default async function Page({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return <ChatRoom conversationId={conversationId} />;
}
