import Link from "next/link";
import AuthPage from "@/components/AuthPage";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";

export default function Forgot() {
  return (
    <AuthPage
      title="Reset your password"
      intro="Enter your email and we'll send a link that works for one hour."
      button="Send the link"
      onSubmit={async ({ email }) => {
        await api("/frontend/auth/forgot-password", { method: "POST", body: { email: email.trim() } });
        return "If that email has an account, the reset link is on its way.";
      }}
      footer={<Link href="/login">Back to log in</Link>}
    >
      <Field label="Email" name="email" type="email" autoComplete="email" required />
    </AuthPage>
  );
}
