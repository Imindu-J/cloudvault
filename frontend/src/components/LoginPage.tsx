import { useState, type FormEvent } from "react";

import { login, type User } from "../api/auth";

type Props = {
    onLogin: (user: User) => void;
}

export default function LoginPage({ onLogin }: Props) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [ loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            const user = await login(email, password);
            onLogin(user);
        } catch (err) {
            setError( err instanceof Error ? err.message : "Login failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center"
        }}>
        <form onSubmit={handleSubmit} style={{
            width: "min(360px, 90vw)",
            display: "grid",
            gap: "14px"
        }}>
            <h1>CloudVault</h1>
            <h2>Sign in</h2>

            <label htmlFor="email">Email</label>
            <input
            id="email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            />

            <label htmlFor="password">Password</label>
            <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            />

            {error && <p role="alert">{error}</p>}

            <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
            </button>
        </form>
        </main>
    );

}
