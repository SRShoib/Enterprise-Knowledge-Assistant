import Link from "next/link";

import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <>
      <AuthForm mode="login" />
      <p className="muted auth-switch">
        Need an account? <Link href="/signup">Create one here</Link>.
      </p>
    </>
  );
}
