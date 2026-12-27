import Link from "next/link";
import { useRouter } from "next/router";
import AuthPage from "@/components/AuthPage";
import { Field } from "@/components/ui";
import { login, safeNext, useUser } from "@/lib/api";

export default function Login() {
  const router = useRouter();
  const { setUser } = useUser();
  return (
    <AuthPage
      title="Log in"
      button="Log in"
      onSubmit={async ({ email, password }) => {
        setUser(await login(email.trim(), password));
        await router.push(safeNext(router.query.next));
      }}
      footer={<><Link href="/forgot-password">Forgot your password?</Link><Link href="/signup">Create an account</Link></>}
    >
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
    </AuthPage>
  );
}
