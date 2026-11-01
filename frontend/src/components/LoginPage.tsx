import { useState, type FormEvent } from "react";
import { login, register, type User } from "../api/auth";
import VaultMark from "./VaultMark";

type Props = {
    onLogin: (user: User) => void;
};

export default function LoginPage({ onLogin }: Props) {
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    function toggleMode() {
        setIsSignUp((previous) => !previous);
        setPassword("");
        setShowPassword(false);
        setConfirmPassword("");
        setError("");
        setMessage("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setMessage("");

        if (isSignUp && password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            if (isSignUp) {
                await register(email.trim(), password);
                setIsSignUp(false);
                setPassword("");
                setShowPassword(false);
                setConfirmPassword("");
                setMessage("Account created. Sign in to continue.");
            } else {
                const user = await login(email.trim(), password);
                onLogin(user);
            }
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="auth-title">
                <div className="auth-brand"><VaultMark /><span>CloudVault</span></div>
                <form className="auth-form" onSubmit={handleSubmit}>
                <h1 id="auth-title">{isSignUp ? "Create account" : "Sign in"}</h1>

                <label htmlFor="email">Email</label>
                <input
                    className="auth-input"
                    id="email"
                    type="email"
                    required
                    maxLength={320}
                    autoComplete="username"
                    value={email}
                    disabled={loading}
                    onChange={(event) => setEmail(event.target.value)}
                />

                <label htmlFor="password">Password</label>
                <input
                    className="auth-input"
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isSignUp ? 12 : undefined}
                    maxLength={isSignUp ? 72 : undefined}
                    autoComplete={
                        isSignUp ? "new-password" : "current-password"
                    }
                    value={password}
                    disabled={loading}
                    onChange={(event) => setPassword(event.target.value)}
                />

                {isSignUp && (
                    <>
                        <small className="field-hint">Use 12–72 characters.</small>

                        <label htmlFor="confirm-password">
                            Confirm password
                        </label>
                        <input
                    className="auth-input"
                            id="confirm-password"
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={12}
                            maxLength={72}
                            autoComplete="new-password"
                            value={confirmPassword}
                            disabled={loading}
                            onChange={(event) =>
                                setConfirmPassword(event.target.value)
                            }
                        />
                    </>
                )}

                <label className="password-toggle">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        disabled={loading}
                        onChange={(event) => setShowPassword(event.target.checked)}
                    />
                    Show password
                </label>

                {error && <p role="alert" className="error">{error}</p>}
                {message && <p role="status" className="success">{message}</p>}

                <button className="primary-button auth-submit" type="submit" disabled={loading}>
                    {loading
                        ? isSignUp
                            ? "Creating account..."
                            : "Signing in..."
                        : isSignUp
                            ? "Sign up"
                            : "Sign in"}
                </button>

                <button
                    className="auth-switch"
                    type="button"
                    disabled={loading}
                    onClick={toggleMode}
                >
                    {isSignUp
                        ? "Have an account? Sign in"
                        : "Need an account? Sign up"}
                </button>
            </form>
            </section>
        </main>
    );
}
