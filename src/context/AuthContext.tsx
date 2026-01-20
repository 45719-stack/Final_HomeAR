import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { authService, ApiError } from '../services/api'; // Import backend API
import type { User } from '../services/authTypes';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<void>;
    signup: (name: string, email: string, password: string) => Promise<void>;
    logout: () => void;
    clearError: () => void;
    setAuthUser: (user: User, token: string) => void;
    updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEY = 'homear_auth';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // Initial check: Restore session from localStorage
    useEffect(() => {
        const checkAuth = async () => {
            setLoading(true);
            try {
                // Check if user data exists locally
                const storedAuth = localStorage.getItem(STORAGE_KEY);

                if (storedAuth) {
                    const { user: storedUser } = JSON.parse(storedAuth);
                    if (storedUser) {
                        setUser(storedUser);
                    }
                    // We could verify token validity here if needed
                } else {
                    // Start clean if no session
                    setUser(null);
                }
            } catch (err) {
                console.error("Auth restore error:", err);
                localStorage.removeItem(STORAGE_KEY);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    const setAuthUser = (userData: User, token: string) => {
        // Persist to localStorage
        const authData = { user: userData, token };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
        setUser(userData);
    };

    const login = async (email: string, password: string) => {
        setLoading(true);
        setError(null);
        try {
            const data = await authService.login(email, password);
            const userData = data.user;
            // Token is mocked in authService.login if backend doesn't provide it
            setAuthUser(userData, data.token);
        } catch (err: unknown) {
            console.error("Login failed:", err);
            const message = err instanceof ApiError ? err.message : 'Login failed. Please try again.';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    };

    const signup = async (name: string, email: string, password: string) => {
        setLoading(true);
        setError(null);
        try {
            const res = await authService.signup(name, email, password);
            // Backend should return user object with plan now.
            // Create a session immediately (Auto-login)
            const newUser = res.user;
            const token = 'backend-token-' + Date.now(); // Mock token for session

            // Ensure plan is set (fallback to free if missing)
            if (!newUser.plan) newUser.plan = 'free';

            setAuthUser(newUser, token);
        } catch (err: unknown) {
            console.error("Signup failed:", err);
            const message = err instanceof ApiError ? err.message : 'Signup failed. Please try again.';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem(STORAGE_KEY);
        // Also clear legacy keys just in case
        localStorage.removeItem('user');
        localStorage.removeItem('token');

        setUser(null);
        window.location.href = '/login'; // Force redirect
    };

    const clearError = () => setError(null);

    const updateUser = (updates: Partial<User>) => {
        if (user) {
            const updatedUser = { ...user, ...updates };
            // Retrieve token to keep it valid
            const stored = localStorage.getItem(STORAGE_KEY);
            const token = stored ? JSON.parse(stored).token : 'updated-token';
            setAuthUser(updatedUser, token);
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            error,
            login,
            signup,
            logout,
            clearError,
            setAuthUser,
            updateUser
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

