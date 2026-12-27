import Link from "next/link";
import AuthPage from "@/components/AuthPage";
import { Field } from "@/components/ui";
import { api } from "@/lib/api";

export default function Signup() {
  return (
    <AuthPage
      title="Create an account"
      intro="You need one to register a project and follow its review."
      button="Create account"
      onSubmit={async (v) => {
        const { emailSent } = await api("/frontend/auth/signup", { method: "POST", body: { ...v, email: v.email.trim() } });
        return `Your account is ready and you can log in now.${emailSent ? ` We also sent a link to ${v.email.trim()} to confirm your email.` : ""}`;
      }}
      footer={<Link href="/login">Log in</Link>}
    >
      <Field label="Name" name="name" autoComplete="name" required />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Location" name="location" autoComplete="address-level2" placeholder="Town or district, state" required />
      <Field label="Phone" name="contactNumber" type="tel" autoComplete="tel" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters." required />
    </AuthPage>
  );
}
