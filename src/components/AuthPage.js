import { useState } from "react";
import { Title } from "@/components/ui";

// Photo + one form. onSubmit gets the form values; return a string to show it as the success message.
export default function AuthPage({ title, intro, button, onSubmit, children, footer }) {
  const [state, setState] = useState({});
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true });
    try {
      setState({ done: await onSubmit(values) });
    } catch (err) {
      setState({ error: err.message });
    }
  }
  return (
    <div className="auth">
      <Title>{title}</Title>
      <div className="auth-photo" role="img" aria-label="Terraced hillside fields" />
      <section>
        <h1>{title}</h1>
        {state.done ? <p className="lead" role="status">{state.done}</p> : (
          <>
            {intro && <p className="lead">{intro}</p>}
            {button && (
              <form onSubmit={submit}>
                {children}
                {state.error && <p className="form-error" role="alert">{state.error}</p>}
                <button className="btn primary" disabled={state.busy}>{state.busy ? "One moment" : button}</button>
              </form>
            )}
          </>
        )}
        {footer && <div className="auth-foot">{footer}</div>}
      </section>
    </div>
  );
}
