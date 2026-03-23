import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;
  if (token) redirect("/chats");

  // Middleware should redirect unauthenticated users to /login,
  // but keep this page safe if that changes.
  return <div />;
}
