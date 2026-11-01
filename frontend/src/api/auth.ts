export type User = {
    id: string;
    email: string;
};

export type CsrfToken = {
    headerName: string;
    token: string;
};

export async function getCsrfToken(): Promise<CsrfToken> {
    const response = await fetch("/api/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("Failed to initialize authentication");
    }

    return response.json();
}

export async function register(
    email: string,
    password: string
): Promise<User> {
    const csrf = await getCsrfToken();

    const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        if (response.status === 409) {
            throw new Error("This email is already registered.");
        }
        if (response.status === 400) {
            throw new Error(
                "Enter a valid email and a password of 12–72 characters."
            );
        }
        throw new Error("Could not create your account. Please try again.");
    }

    return response.json();
}

export async function login(
    email: string,
    password: string
): Promise<User> {
    // Obtain csrf token for this session
    const csrf = await getCsrfToken();

    // Spring security from login expects URL encoded fields
    const body = new URLSearchParams({
        username: email,
        password: password,
    });

    const response = await fetch("api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-type": "application/x-www-form-urlencoded",
            [csrf.headerName]: csrf.token,
        },
        body,
    });

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Incorrest email or password");
        }
        throw new Error("Login failes");
    }

    return getCurrentUser();

}

export async function getCurrentUser(): Promise<User> {
    const response = await fetch("api/users/me", {
        credentials: "same-origin",
    });

    if (!response.ok) {
        throw new Error("Not authenticated");
    }

    return response.json();
}

export async function logout(): Promise<void> {
    const csrf = await getCsrfToken();

    const response = await fetch("api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            [csrf.headerName]: csrf.token,
        },
    });

    if (!response.ok) {
        throw new Error("Logout failed");
    }
}
