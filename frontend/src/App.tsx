
import { useEffect, useState } from "react";
import LoginPage from "./components/LoginPage";
import DrivePage from "./components/DrivePage";
import {
  getCurrentUser,
  logout,
  type User,
} from "./api/auth";
import "./App.css";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    setError("");

    try {
      await logout();
      setUser(null);
    } catch {
      setError("Could not sign out. Please try again.");
    }
  }

  if (loading) {
    return <p>Loading CloudVault...</p>;
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <DrivePage
        user={user}
        onLogout={handleLogout}
      />
    </>
  );
}
