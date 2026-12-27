import Link from "next/link";
import { useRouter } from "next/router";
import AuthPage from "@/components/AuthPage";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";

export default function Reset() {
  const { token } = useRouter().query;
  return (
    <AuthPage
      title="Choose a new password"
      button="Save password"
      onSubmit={async ({ password }) => {
        await api(`/frontend/auth/reset-password/${encodeURIComponent(token)}`, { method: "POST", body: { password } });
        return "Your password is changed. You can log in with it now.";
      }}
      footer={<Link href="/login">Log in</Link>}
    >
      <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters." required />
    </AuthPage>
  );
}
