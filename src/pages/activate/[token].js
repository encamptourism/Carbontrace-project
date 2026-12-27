import Link from "next/link";
import { useRouter } from "next/router";
import AuthPage from "@/components/AuthPage";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";
import { useState } from "react";

export default function Activate() {
  const { token } = useRouter().query;
  const [failed, setFailed] = useState("");
  // A button rather than activating on load: mail scanners open links and would use up the token.
  return failed ? (
    <AuthPage
      key="resend"
      title="That link didn't work"
      intro={`${failed} Enter your email and we'll send a new one.`}
      button="Send a new link"
      onSubmit={async ({ email }) => {
        await api("/frontend/auth/resend-activation", { method: "POST", body: { email: email.trim() } });
        return "If that account still needs activating, a new link is on its way.";
      }}
    >
      <Field label="Email" name="email" type="email" autoComplete="email" required />
    </AuthPage>
  ) : (
    <AuthPage
      key="activate"
      title="Activate your account"
      intro="One click and you can start registering projects."
      button="Activate"
      onSubmit={async () => {
        try {
          await api(`/frontend/auth/activate/${encodeURIComponent(token)}`);
          return "Your account is active.";
        } catch (err) { setFailed(err.message.replace(/\.?$/, ".")); }
      }}
      footer={<Link href="/login">Log in</Link>}
    />
  );
}
