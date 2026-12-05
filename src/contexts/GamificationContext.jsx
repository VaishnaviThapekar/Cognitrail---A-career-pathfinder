import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

// Create Gamification Context
const GamificationContext = createContext();

const DEFAULT_STATS = {
    totalPoints: 0,
    currentLevel: 1,
    quizzesTaken: 0,
    careersExplored: 0,
    careersSaved: 0,
    newsRead: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastLoginDate: null,
    profileComplete: false,
    itemsShared: 0,
    chatQuestions: 0,
    earlyLogin: false,
    lateLogin: false,
    unlockedAchievements: [],
};

// Points system
const POINTS = {
    QUIZ_COMPLETE: 100,
    CAREER_EXPLORED: 10,
    CAREER_SAVED: 5,
    NEWS_READ: 5,
    DAILY_LOGIN: 20,
    PROFILE_COMPLETE: 50,
    STREAK_BONUS: 50,
    CHAT_QUESTION: 3,
    NEWS_SHARED: 10,
};

// Level thresholds
const LEVELS = [
    { level: 1, name: 'Beginner Explorer', minPoints: 0, maxPoints: 99 },
    { level: 2, name: 'Career Seeker', minPoints: 100, maxPoints: 249 },
    { level: 3, name: 'Path Finder', minPoints: 250, maxPoints: 499 },
    { level: 4, name: 'Goal Oriented', minPoints: 500, maxPoints: 999 },
    { level: 5, name: 'Career Expert', minPoints: 1000, maxPoints: 1999 },
    { level: 6, name: 'Career Master', minPoints: 2000, maxPoints: 3999 },
    { level: 7, name: 'Career Guru', minPoints: 4000, maxPoints: 7999 },
    { level: 8, name: 'Career Legend', minPoints: 8000, maxPoints: 15999 },
    { level: 9, name: 'Career Champion', minPoints: 16000, maxPoints: 31999 },
    { level: 10, name: 'Career Titan', minPoints: 32000, maxPoints: Infinity },
];

// Achievements
const ACHIEVEMENTS = [
    {
        id: 'first_quiz',
        name: 'Quiz Master',
        description: 'Complete your first career quiz',
        icon: '🎯',
        points: POINTS.QUIZ_COMPLETE,
        condition: (stats) => stats.quizzesTaken >= 1,
    },
    {
        id: 'explorer_10',
        name: 'Career Explorer',
        description: 'Explore 10 different careers',
        icon: '🔍',
        points: 50,
        condition: (stats) => stats.careersExplored >= 10,
    },
    {
        id: 'bookworm',
        name: 'Bookworm',
        description: 'Save 5 careers to your profile',
        icon: '📚',
        points: 30,
        condition: (stats) => stats.careersSaved >= 5,
    },
    {
        id: 'news_reader',
        name: 'Stay Updated',
        description: 'Read 10 news articles',
        icon: '📰',
        points: 40,
        condition: (stats) => stats.newsRead >= 10,
    },
    {
        id: 'week_streak',
        name: 'Dedicated Learner',
        description: 'Maintain a 7-day login streak',
        icon: '🔥',
        points: 100,
        condition: (stats) => stats.currentStreak >= 7,
    },
    {
        id: 'profile_pro',
        name: 'Profile Pro',
        description: 'Complete your profile 100%',
        icon: '👤',
        points: POINTS.PROFILE_COMPLETE,
        condition: (stats) => stats.profileComplete === true,
    },
    {
        id: 'social_sharer',
        name: 'Social Butterfly',
        description: 'Share 5 careers or news',
        icon: '🦋',
        points: 50,
        condition: (stats) => stats.itemsShared >= 5,
    },
    {
        id: 'chatty',
        name: 'Curious Mind',
        description: 'Ask 20 questions in chatbot',
        icon: '💬',
        points: 60,
        condition: (stats) => stats.chatQuestions >= 20,
    },
    {
        id: 'early_bird',
        name: 'Early Bird',
        description: 'Login before 8 AM',
        icon: '🌅',
        points: 25,
        condition: (stats) => stats.earlyLogin === true,
    },
    {
        id: 'night_owl',
        name: 'Night Owl',
        description: 'Login after 10 PM',
        icon: '🦉',
        points: 25,
        condition: (stats) => stats.lateLogin === true,
    },
];

// Hook to use gamification context
export function useGamification() {
    const context = useContext(GamificationContext);
    if (!context) {
        throw new Error('useGamification must be used within GamificationProvider');
    }
    return context;
}

export function GamificationProvider({ children }) {
    // Load from localStorage or initialize safely
    const loadStats = () => {
        try {
            const saved = localStorage.getItem('gamification_stats');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && typeof parsed === 'object') {
                    return {
                        ...DEFAULT_STATS,
                        ...parsed,
                        unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : []
                    };
                }
            }
        } catch (error) {
            console.warn('Corrupted gamification_stats reset:', error);
        }
        return { ...DEFAULT_STATS };
    };

    const [stats, setStats] = useState(loadStats);
    const [showLevelUp, setShowLevelUp] = useState(false);
    const [showAchievement, setShowAchievement] = useState(null);
    const levelTimerRef = useRef(null);
    const achievementTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (levelTimerRef.current) clearTimeout(levelTimerRef.current);
            if (achievementTimerRef.current) clearTimeout(achievementTimerRef.current);
        };
    }, []);

    // Save to localStorage whenever stats change
    useEffect(() => {
        try {
            localStorage.setItem('gamification_stats', JSON.stringify(stats));
        } catch (error) {
            console.warn('Could not persist gamification_stats:', error);
        }
    }, [stats]);

    const triggerLevelUpToast = useCallback(() => {
        setShowLevelUp(true);
        if (levelTimerRef.current) clearTimeout(levelTimerRef.current);
        levelTimerRef.current = setTimeout(() => setShowLevelUp(false), 5000);
    }, []);

    const triggerAchievementToast = useCallback((achievement) => {
        setShowAchievement(achievement);
        if (achievementTimerRef.current) clearTimeout(achievementTimerRef.current);
        achievementTimerRef.current = setTimeout(() => setShowAchievement(null), 5000);
    }, []);

    // Calculate current level
    const getCurrentLevel = (points) => {
        return LEVELS.find(level => points >= level.minPoints && points <= level.maxPoints) || LEVELS[0];
    };

    // Atomic state transition that awards points AND checks/unlocks achievements against the up-to-date stats
    const applyStatsUpdate = useCallback((updaterFn) => {
        let leveledUp = false;
        let newlyUnlocked = null;

        setStats(prev => {
            const next = updaterFn(prev);
            if (!next || next === prev) return prev;

            const unlockedIds = Array.isArray(next.unlockedAchievements) ? [...next.unlockedAchievements] : [];
            let bonusPoints = 0;

            ACHIEVEMENTS.forEach(achievement => {
                if (!unlockedIds.includes(achievement.id) && achievement.condition(next)) {
                    unlockedIds.push(achievement.id);
                    bonusPoints += achievement.points;
                    newlyUnlocked = achievement;
                }
            });

            const finalPoints = (next.totalPoints || 0) + bonusPoints;
            const oldLevel = getCurrentLevel(prev.totalPoints || 0);
            const newLevel = getCurrentLevel(finalPoints);
            if (newLevel.level > oldLevel.level) {
                leveledUp = true;
            }

            return {
                ...next,
                totalPoints: finalPoints,
                currentLevel: newLevel.level,
                unlockedAchievements: unlockedIds,
            };
        });

        // Fire notifications outside state updater
        setTimeout(() => {
            if (leveledUp) triggerLevelUpToast();
            if (newlyUnlocked) triggerAchievementToast(newlyUnlocked);
        }, 0);
    }, [triggerLevelUpToast, triggerAchievementToast]);

    // Check login streak on mount
    useEffect(() => {
        const today = new Date().toDateString();
        const lastLogin = stats.lastLoginDate;

        if (lastLogin !== today) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toDateString();

            const hour = new Date().getHours();
            const isEarlyBird = hour < 8;
            const isNightOwl = hour >= 22;

            applyStatsUpdate(prev => {
                if (prev.lastLoginDate === today) return prev;
                const newStreak = prev.lastLoginDate === yesterdayStr ? (prev.currentStreak || 0) + 1 : 1;
                const streakBonus = newStreak % 7 === 0 ? POINTS.STREAK_BONUS : 0;

                return {
                    ...prev,
                    currentStreak: newStreak,
                    longestStreak: Math.max(newStreak, prev.longestStreak || 0),
                    lastLoginDate: today,
                    totalPoints: (prev.totalPoints || 0) + POINTS.DAILY_LOGIN + streakBonus,
                    earlyLogin: prev.earlyLogin || isEarlyBird,
                    lateLogin: prev.lateLogin || isNightOwl,
                };
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Add points and check for level up / achievements
    const addPoints = useCallback((points) => {
        if (!Number.isFinite(points) || points <= 0) return;
        applyStatsUpdate(prev => ({
            ...prev,
            totalPoints: (prev.totalPoints || 0) + points,
        }));
    }, [applyStatsUpdate]);

    // Action trackers
    const trackQuizComplete = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            quizzesTaken: (prev.quizzesTaken || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.QUIZ_COMPLETE,
        }));
    };

    const trackCareerExplored = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            careersExplored: (prev.careersExplored || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.CAREER_EXPLORED,
        }));
    };

    const trackCareerSaved = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            careersSaved: (prev.careersSaved || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.CAREER_SAVED,
        }));
    };

    const trackNewsRead = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            newsRead: (prev.newsRead || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.NEWS_READ,
        }));
    };

    const trackChatQuestion = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            chatQuestions: (prev.chatQuestions || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.CHAT_QUESTION,
        }));
    };

    const trackItemShared = () => {
        applyStatsUpdate(prev => ({
            ...prev,
            itemsShared: (prev.itemsShared || 0) + 1,
            totalPoints: (prev.totalPoints || 0) + POINTS.NEWS_SHARED,
        }));
    };

    const trackProfileComplete = () => {
        applyStatsUpdate(prev => {
            if (prev.profileComplete) return prev;
            return {
                ...prev,
                profileComplete: true,
                totalPoints: (prev.totalPoints || 0) + POINTS.PROFILE_COMPLETE,
            };
        });
    };

    // Get progress to next level
    const getProgressToNextLevel = () => {
        const currentLevel = getCurrentLevel(stats.totalPoints);
        const nextLevel = LEVELS.find(l => l.level === currentLevel.level + 1);

        if (!nextLevel) return 100; // Max level

        const pointsInCurrentLevel = stats.totalPoints - currentLevel.minPoints;
        const pointsNeededForNextLevel = nextLevel.minPoints - currentLevel.minPoints;

        return Math.min(100, (pointsInCurrentLevel / pointsNeededForNextLevel) * 100);
    };

    // Get unlocked achievements
    const getUnlockedAchievements = () => {
        return ACHIEVEMENTS.filter(a => stats.unlockedAchievements.includes(a.id));
    };

    // Get locked achievements
    const getLockedAchievements = () => {
        return ACHIEVEMENTS.filter(a => !stats.unlockedAchievements.includes(a.id));
    };

    const currentLvl = getCurrentLevel(stats.totalPoints);
    const unlockedAchs = getUnlockedAchievements();

    const value = {
        stats,
        currentLevel: currentLvl,
        level: currentLvl.level,
        points: stats.totalPoints,
        achievements: unlockedAchs,
        progressToNextLevel: getProgressToNextLevel(),
        unlockedAchievements: unlockedAchs,
        lockedAchievements: getLockedAchievements(),
        showLevelUp,
        showAchievement,
        trackQuizComplete,
        trackCareerExplored,
        trackCareerSaved,
        trackNewsRead,
        trackChatQuestion,
        trackItemShared,
        trackProfileComplete,
        addPoints,
        awardPoints: addPoints,
        POINTS,
        LEVELS,
        ACHIEVEMENTS,
    };

    return (
        <GamificationContext.Provider value={value}>
            {children}
        </GamificationContext.Provider>
    );
}