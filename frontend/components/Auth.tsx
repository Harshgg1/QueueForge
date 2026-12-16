"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { Brand } from "./Forge";
import { useLogin } from "@/hooks/useLogin";
import { useSignup } from "@/hooks/useSignup";

function Form({ signup }: { signup: boolean }) {
  const [show, toggle] = useState(false);
  const login = useLogin(),
    register = useSignup();
  const mutation = signup ? register : login;
  const tool = useSearchParams().get("tool");
  const query = tool ? "?tool=" + encodeURIComponent(tool) : "";
  const title = signup ? "Create account" : "Log in";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const details = {
          email: String(f.get("email")),
          password: String(f.get("password")),
        };
        const onSuccess = () => window.location.assign("/dashboard" + query);
        if (signup)
          register.mutate(
            { ...details, name: String(f.get("name")) },
            { onSuccess },
          );
        else login.mutate(details, { onSuccess });
      }}
    >
      <div className="eyebrow">
        <i /> QueueForge workspace
      </div>
      <h1>
        {signup ? "Create account" : "Welcome back"}
        <em>.</em>
      </h1>
      {signup && (
        <label>
          Full name
          <input
            required
            name="name"
            autoComplete="name"
            placeholder="Your name"
          />
        </label>
      )}
      <label>
        Email address
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
      </label>
      <label>
        Password
        <input
          required
          type={show ? "text" : "password"}
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder="Enter your password"
        />
        <button
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </label>
      {mutation.isError && (
        <p role="alert">
          {signup
            ? "Unable to sign up. Check your details or try logging in."
            : "Unable to log in. Check your email and password."}
        </p>
      )}
      <button className="btn primary" disabled={mutation.isPending}>
        {mutation.isPending ? "Please wait…" : title}
        <ArrowRight size={18} />
      </button>
      <p>
        {signup ? "Already registered?" : "New to QueueForge?"}{" "}
        <Link href={(signup ? "/login" : "/signup") + query}>
          {signup ? "Log in" : "Create account"}
        </Link>
      </p>
    </form>
  );
}
export default function Auth({ signup = false }: { signup?: boolean }) {
  return (
    <main className="auth wrap">
      <Brand />
      <div className="authGrid">
        <div className="machine" />
        <Suspense>
          <Form signup={signup} />
        </Suspense>
      </div>
    </main>
  );
}
