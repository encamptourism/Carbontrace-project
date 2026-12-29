import { useState } from "react";
import Photo from "@/components/Photo";
import { Title } from "@/components/ui";

// A photo beside one form. onSubmit gets the form values; return a string to show it as the success message.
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
      <div className="auth-art"><Photo id="bridge" sizes="(max-width: 860px) 100vw, 55vw" priority /></div>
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
