import Link from "next/link";

import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <>
      <AuthForm mode="signup" />
      <p className="muted auth-switch">
        Already have an account? <Link href="/login">Sign in here</Link>.
      </p>
    </>
  );
}
