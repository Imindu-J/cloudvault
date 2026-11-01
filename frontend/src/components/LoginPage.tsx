import { useState, type FormEvent, type CSSProperties } from "react";
import { login, register, type User } from "../api/auth";

type Props = {
    onLogin: (user: User) => void;
};

export default function LoginPage({ onLogin }: Props) {
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const inputStyle: CSSProperties = {
        width: "100%", minWidth: 0, padding: "12px 14px",
        background: "#0f172a", color: "#f8fafc",
        border: "1px solid #64748b", borderRadius: "8px",
        fontSize: "16px", colorScheme: "dark",
    };
    const buttonStyle: CSSProperties = {
        padding: "12px 16px", border: "1px solid #3b82f6",
        borderRadius: "8px", background: "#2563eb",
        color: "#ffffff", fontWeight: 600,
    };

    function toggleMode() {
        setIsSignUp((previous) => !previous);
        setPassword("");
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
        <main
            style={{
                minHeight: "100svh",
                width: "100vw",
                marginInline: "calc(50% - 50vw)",
                padding: "32px 16px",
                background: "radial-gradient(ellipse at top, #1e3a5f, #0f172a 70%)",
                color: "#e2e8f0",
                textAlign: "left",
                colorScheme: "dark",
                display: "grid",
                placeItems: "center",
            }}
        >
            <form
                onSubmit={handleSubmit}
                style={{
                    width: "min(400px, 100%)",
                    minWidth: 0,
                    padding: "clamp(20px, 5vw, 32px)",
                    background: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: "16px",
                    boxShadow: "0 24px 60px rgba(0, 0, 0, 0.3)",
                    display: "grid",
                    gap: "14px",
                }}
            >
                <h1 style={{ margin: 0, color: "#60a5fa", fontSize: "32px", lineHeight: 1.2, letterSpacing: "-0.5px" }}>CloudVault</h1>
                <h2 style={{ margin: "0 0 8px", color: "#f8fafc", fontSize: "22px" }}>{isSignUp ? "Create an account" : "Sign in"}</h2>

                <label htmlFor="email">Email</label>
                <input
                    style={inputStyle}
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
                    style={inputStyle}
                    id="password"
                    type="password"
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
                        <small style={{ color: "#cbd5e1" }}>Use 12–72 characters.</small>

                        <label htmlFor="confirm-password">
                            Confirm password
                        </label>
                        <input
                    style={inputStyle}
                            id="confirm-password"
                            type="password"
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

                {error && <p role="alert" style={{ color: "#fecaca", background: "#450a0a", padding: "12px", borderRadius: "8px", overflowWrap: "anywhere" }}>{error}</p>}
                {message && <p role="status" style={{ color: "#bbf7d0", background: "#052e16", padding: "12px", borderRadius: "8px" }}>{message}</p>}

                <button style={buttonStyle} type="submit" disabled={loading}>
                    {loading
                        ? isSignUp
                            ? "Creating account..."
                            : "Signing in..."
                        : isSignUp
                            ? "Sign up"
                            : "Sign in"}
                </button>

                <button
                    style={{ ...buttonStyle, background: "transparent", borderColor: "#64748b", color: "#bfdbfe" }}
                    type="button"
                    disabled={loading}
                    onClick={toggleMode}
                >
                    {isSignUp
                        ? "Already have an account? Sign in"
                        : "Need an account? Sign up"}
                </button>
            </form>
        </main>
    );
}
