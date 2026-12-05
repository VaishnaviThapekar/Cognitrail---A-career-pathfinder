import React, { createContext, useContext, useState, useEffect } from 'react';

// Create Auth Context
const AuthContext = createContext();

// Custom hook to use auth
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

const generateAvatar = (name) => {
    const colors = [
        'bg-zinc-800 text-white border border-zinc-700',
        'bg-zinc-900 text-white border border-zinc-700',
        'bg-black text-white border border-zinc-800',
        'bg-zinc-700 text-white border border-zinc-600',
        'bg-zinc-950 text-white border border-zinc-800',
    ];
    const initials = (name || 'User')
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    return {
        initials,
        color: colors[Math.floor(Math.random() * colors.length)]
    };
};

const buildNewUser = (userData) => ({
    id: Date.now(),
    ...userData,
    createdAt: new Date().toISOString(),
    avatar: generateAvatar(userData.name),
    stats: {
        quizzesTaken: 0,
        careersExplored: 0,
        hoursLearned: 0,
        achievementsUnlocked: 0,
    },
    savedCareers: [],
    preferences: {
        theme: 'light',
        notifications: true,
    }
});

const safeReadUsers = () => {
    try {
        const parsed = JSON.parse(localStorage.getItem('cognitrial_users') || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const safeSaveUsers = (users) => {
    try {
        localStorage.setItem('cognitrial_users', JSON.stringify(users));
    } catch (error) {
        console.warn('Could not persist users:', error);
    }
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem('cognitrial_user');
            if (savedUser) {
                const parsed = JSON.parse(savedUser);
                return parsed && typeof parsed === 'object' ? parsed : null;
            }
        } catch (error) {
            console.error('Error loading user:', error);
            try {
                localStorage.removeItem('cognitrial_user');
            } catch {
                // ignore storage cleanup errors
            }
        }
        return null;
    });
    const [loading] = useState(false);

    // Save user to localStorage whenever it changes
    useEffect(() => {
        try {
            if (user) {
                localStorage.setItem('cognitrial_user', JSON.stringify(user));
            } else {
                localStorage.removeItem('cognitrial_user');
            }
        } catch (error) {
            console.warn('Could not sync active user:', error);
        }
    }, [user]);

    // Sign Up function
    const signUp = (userData) => {
        const targetEmail = (userData?.email || '').toLowerCase().trim();
        if (!targetEmail) {
            return { success: false, error: 'Please enter a valid email address' };
        }

        const users = safeReadUsers();
        if (users.some(u => u.email && u.email.toLowerCase().trim() === targetEmail)) {
            return { success: false, error: 'An account with this email already exists' };
        }

        const newUser = buildNewUser({ ...userData, email: targetEmail });
        users.push(newUser);
        safeSaveUsers(users);

        setUser(newUser);
        return { success: true, user: newUser };
    };

    // Sign In function
    const signIn = (email, password) => {
        const users = safeReadUsers();
        const targetEmail = (email || '').toLowerCase().trim();
        if (!targetEmail) {
            return { success: false, error: 'Please enter a valid email address' };
        }

        const foundUser = users.find(u => u.email && u.email.toLowerCase().trim() === targetEmail);

        if (foundUser) {
            if (foundUser.password === password) {
                const updatedFound = { ...foundUser, lastLogin: new Date().toISOString() };
                const updatedUsers = users.map(u => u.id === foundUser.id ? updatedFound : u);
                safeSaveUsers(updatedUsers);
                setUser(updatedFound);
                return { success: true, user: updatedFound };
            } else {
                return { success: false, error: 'Incorrect password for this account' };
            }
        }

        // Auto-create clean student account if signing in for the first time
        const rawName = targetEmail.split('@')[0].replace(/[._-]/g, ' ').trim();
        const defaultName = rawName ? rawName.charAt(0).toUpperCase() + rawName.slice(1) : 'Student';
        const newUser = buildNewUser({
            name: defaultName,
            email: targetEmail,
            password: password
        });

        users.push(newUser);
        safeSaveUsers(users);
        setUser(newUser);
        return { success: true, user: newUser };
    };

    // Sign Out function
    const signOut = () => {
        setUser(null);
        try {
            localStorage.removeItem('cognitrial_user');
        } catch {
            // ignore
        }
    };

    // Delete current user account
    const deleteAccount = () => {
        if (!user) return { success: false, error: 'Not signed in' };
        const users = safeReadUsers().filter(u => u.id !== user.id);
        safeSaveUsers(users);
        signOut();
        return { success: true };
    };

    // Update user profile
    const updateProfile = (updates) => {
        if (!user) return { success: false, error: 'Not signed in' };
        const updatedUser = {
            ...user,
            ...updates,
            preferences: updates?.preferences
                ? { ...(user.preferences || {}), ...updates.preferences }
                : user.preferences
        };

        const users = safeReadUsers();
        const updatedUsers = users.map(u => u.id === user.id ? updatedUser : u);
        safeSaveUsers(updatedUsers);

        setUser(updatedUser);
        return { success: true, user: updatedUser };
    };

    // Update user stats
    const updateStats = (statUpdates) => {
        if (!user) return;
        const updatedUser = {
            ...user,
            stats: { ...(user.stats || {}), ...statUpdates }
        };

        const users = safeReadUsers();
        const updatedUsers = users.map(u => u.id === user.id ? updatedUser : u);
        safeSaveUsers(updatedUsers);

        setUser(updatedUser);
    };

    // Save career
    const saveCareer = (career) => {
        if (!user || !career) return { success: false, error: 'Not signed in' };
        const savedCareers = user.savedCareers || [];
        const careerKey = career.id || career.name;

        // Check if already saved
        if (savedCareers.some(c => (c.id || c.name) === careerKey)) {
            return { success: false, error: 'Career already saved' };
        }

        const updatedUser = {
            ...user,
            savedCareers: [...savedCareers, { ...career, savedAt: new Date().toISOString() }]
        };

        const users = safeReadUsers();
        const updatedUsers = users.map(u => u.id === user.id ? updatedUser : u);
        safeSaveUsers(updatedUsers);

        setUser(updatedUser);
        return { success: true };
    };

    // Remove saved career
    const removeSavedCareer = (careerId) => {
        if (!user) return;
        const updatedUser = {
            ...user,
            savedCareers: (user.savedCareers || []).filter(c => (c.id || c.name) !== careerId)
        };

        const users = safeReadUsers();
        const updatedUsers = users.map(u => u.id === user.id ? updatedUser : u);
        safeSaveUsers(updatedUsers);

        setUser(updatedUser);
    };

    const value = {
        user,
        loading,
        signUp,
        signIn,
        signOut,
        deleteAccount,
        updateProfile,
        updateStats,
        saveCareer,
        removeSavedCareer,
        isAuthenticated: !!user,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export default AuthContext;