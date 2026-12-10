import axios from "axios";
import React, { useState, useEffect } from "react";
import InputField from "../../components/InputField";
import { Mail, Lock } from "lucide-react";
import client from "../../api/client";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { safeNext } from "../../utils/nav";
import GoogleButton from "../../components/GoogleButton";
import Spinner from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const search = next ? `?next=${encodeURIComponent(next)}` : "";
  const {login, token} = useAuth();
  const oauthError = ["oauth_failed", "oauth_state"].includes(searchParams.get("error") ?? "");

  useEffect(() => {
    if (token) navigate(next ?? "/", { replace: true });
  }, [token, navigate, next]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setSubmitting(true);
    try {
      const response = await client.post("/auth/login", { email, password });
      login(response.data.access_token)
      navigate(next ?? "/");
    } catch (err) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setError(typeof detail === "string" && detail ? detail : "Something went wrong");
      setSubmitting(false); // on success the page navigates away, so the spinner stays until then
    }
  };

  return (
    <div className="auth-page">
      <p className="auth-wordmark">bloom</p>

      <h1 className="auth-heading">Welcome Back</h1>
      <p className="auth-subtitle">Sign in to your Account</p>

      <form onSubmit={handleSubmit} className="auth-form">
        <fieldset disabled={submitting} aria-busy={submitting} className="space-y-3 border-0 p-0 m-0 min-w-0">
        <InputField
          type="email"
          icon={<Mail size={16} />}
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <InputField
          type="password"
          icon={<Lock size={16} />}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="input-error">{error}</p>}
        {oauthError && !error && <p className="input-error">Google sign-in failed. Please try again.</p>}

        <button type="submit" className="btn-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
          {submitting ? <><Spinner /> Signing in…</> : "Login"}
        </button>
        </fieldset>
      </form>

      <GoogleButton />

      <p className="auth-footer">
        Don't have an account?{" "}
        <Link to={`/register${search}`} className="auth-link">Register</Link>
      </p>
    </div>
  );
};

export default LoginPage;
