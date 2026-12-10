import axios from "axios";
import React, { useState } from "react";
import InputField from "../../components/InputField";
import { Mail, UserPen, Lock } from "lucide-react";
import client from "../../api/client";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { safeNext } from "../../utils/nav";
import GoogleButton from "../../components/GoogleButton";
import Spinner from "../../components/Spinner";

const RegisterPage = () => {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const search = next ? `?next=${encodeURIComponent(next)}` : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!displayName || !email || !password || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await client.post("/auth/register", {
        display_name: displayName,
        email,
        password,
      });
      navigate(`/login${search}`);
    } catch (err) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setError(typeof detail === "string" && detail ? detail : "Something went wrong");
      setSubmitting(false); // on success the page navigates away, so the spinner stays until then
    }
  };

  return (
    <div className="auth-page">
      <p className="auth-wordmark">bloom</p>

      <h1 className="auth-heading">Create account</h1>
      <p className="auth-subtitle">Track your cycle with care</p>

      <form onSubmit={handleSubmit} className="auth-form">
        <fieldset disabled={submitting} aria-busy={submitting} className="space-y-3 border-0 p-0 m-0 min-w-0">
        <InputField
          type="text"
          icon={<UserPen size={16} />}
          placeholder="Your Name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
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
        <InputField
          type="password"
          icon={<Lock size={16} />}
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        {error && <p className="input-error">{error}</p>}

        <button type="submit" className="btn-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
          {submitting ? <><Spinner /> Creating account…</> : "Create account"}
        </button>
        </fieldset>
      </form>

      <GoogleButton />

      <p className="auth-footer">
        Already have an account?{" "}
        <Link to={`/login${search}`} className="auth-link">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
