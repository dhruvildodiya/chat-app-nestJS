import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden z-10 w-full">
      <LoginForm mode="login" redirectTo="/chats" />
    </div>
  );
}
