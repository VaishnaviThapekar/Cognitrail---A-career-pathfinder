// News Service - Fetches real-time career news from multiple sources

const getEnv = () => {
    try {
        return import.meta?.env || {};
    } catch {
        return {};
    }
};

const env = getEnv();

const NEWS_SOURCES = {
    GNEWS: {
        baseUrl: 'https://gnews.io/api/v4',
        apiKey: env.VITE_GNEWS_API_KEY || '',
    },
    NEWSAPI: {
        baseUrl: 'https://newsapi.org/v2',
        apiKey: env.VITE_NEWSAPI_KEY || '',
    },
    NEWSDATA: {
        baseUrl: 'https://newsdata.io/api/1',
        apiKey: env.VITE_NEWSDATA_KEY || '',
    }
};

const hasConfiguredKey = (key) => Boolean(key && typeof key === 'string' && !key.startsWith('YOUR_'));

// Career-related search keywords
const CAREER_KEYWORDS = {
    exams: ['JEE', 'NEET', 'CAT', 'UPSC', 'GATE', 'CLAT', 'entrance exam', 'competitive exam'],
    scholarships: ['scholarship', 'financial aid', 'education grant', 'student funding'],
    jobs: ['hiring', 'recruitment', 'job opening', 'career opportunity', 'placement'],
    trends: ['career trends', 'job market', 'emerging careers', 'future jobs', 'skills demand']
};

const matchesKeyword = (text, keyword) => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match short exam acronyms strictly on word boundaries so "education" never matches "CAT"
    return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
};

// Fetch news from GNews API
export const fetchGNewsCareerNews = async () => {
    if (!hasConfiguredKey(NEWS_SOURCES.GNEWS.apiKey)) return [];
    try {
        const query = 'career OR jobs OR education OR scholarship OR exam';
        const url = `${NEWS_SOURCES.GNEWS.baseUrl}/search?q=${encodeURIComponent(query)}&lang=en&country=in&max=10&apikey=${encodeURIComponent(NEWS_SOURCES.GNEWS.apiKey)}`;

        const response = await fetch(url);
        if (!response.ok) return [];
        const data = await response.json();

        if (Array.isArray(data?.articles)) {
            return data.articles.map((article, index) => {
                const title = article?.title || 'Career Update';
                const summary = article?.description || title;
                const category = categorizeNews(title, summary);
                return {
                    id: `gnews-${index}-${Date.now()}`,
                    category,
                    title,
                    summary,
                    date: article?.publishedAt || new Date().toISOString(),
                    source: article?.source?.name || 'GNews',
                    url: article?.url || '',
                    image: getEmojiForCategory(category),
                    trending: index < 3,
                    featured: index === 0
                };
            });
        }
        return [];
    } catch (error) {
        console.error('Error fetching GNews:', error);
        return [];
    }
};

// Fetch news from NewsAPI
export const fetchNewsAPICareerNews = async () => {
    if (!hasConfiguredKey(NEWS_SOURCES.NEWSAPI.apiKey)) return [];
    try {
        const query = '(career OR jobs OR education OR scholarship) AND (India OR IIT OR engineering)';
        const url = `${NEWS_SOURCES.NEWSAPI.baseUrl}/everything?q=${encodeURIComponent(query)}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${encodeURIComponent(NEWS_SOURCES.NEWSAPI.apiKey)}`;

        const response = await fetch(url);
        if (!response.ok) return [];
        const data = await response.json();

        if (Array.isArray(data?.articles)) {
            return data.articles.map((article, index) => {
                const title = article?.title || 'Career Update';
                const summary = article?.description || article?.content || title;
                const category = categorizeNews(title, summary);
                return {
                    id: `newsapi-${index}-${Date.now()}`,
                    category,
                    title,
                    summary,
                    date: article?.publishedAt || new Date().toISOString(),
                    source: article?.source?.name || 'NewsAPI',
                    url: article?.url || '',
                    image: getEmojiForCategory(category),
                    trending: index < 3,
                    featured: index === 0
                };
            });
        }
        return [];
    } catch (error) {
        console.error('Error fetching NewsAPI:', error);
        return [];
    }
};

// Fetch news from NewsData.io
export const fetchNewsDataCareerNews = async () => {
    if (!hasConfiguredKey(NEWS_SOURCES.NEWSDATA.apiKey)) return [];
    try {
        const query = 'career jobs education scholarship exam';
        const url = `${NEWS_SOURCES.NEWSDATA.baseUrl}/news?apikey=${encodeURIComponent(NEWS_SOURCES.NEWSDATA.apiKey)}&q=${encodeURIComponent(query)}&language=en&country=in`;

        const response = await fetch(url);
        if (!response.ok) return [];
        const data = await response.json();

        if (Array.isArray(data?.results)) {
            return data.results.map((article, index) => {
                const title = article?.title || 'Career Update';
                const summary = article?.description || article?.content || title;
                const category = categorizeNews(title, summary);
                return {
                    id: `newsdata-${index}-${Date.now()}`,
                    category,
                    title,
                    summary,
                    date: article?.pubDate || new Date().toISOString(),
                    source: article?.source_id || 'NewsData',
                    url: article?.link || '',
                    image: getEmojiForCategory(category),
                    trending: index < 3,
                    featured: index === 0
                };
            });
        }
        return [];
    } catch (error) {
        console.error('Error fetching NewsData:', error);
        return [];
    }
};

// Categorize news based on keywords
const categorizeNews = (title, description) => {
    const text = `${title || ''} ${description || ''}`;

    if (CAREER_KEYWORDS.scholarships.some(keyword => matchesKeyword(text, keyword))) {
        return 'Scholarships';
    }
    if (CAREER_KEYWORDS.exams.some(keyword => matchesKeyword(text, keyword))) {
        return 'Exams';
    }
    if (CAREER_KEYWORDS.jobs.some(keyword => matchesKeyword(text, keyword))) {
        return 'Jobs';
    }
    return 'Trends';
};

// Get emoji based on category
const getEmojiForCategory = (category) => {
    const emojiMap = {
        'Exams': '📝',
        'Scholarships': '🎓',
        'Jobs': '💼',
        'Trends': '📊'
    };
    return emojiMap[category] || '📰';
};

// Fetch news via server-side proxy when deployed in browser
export const fetchProxyCareerNews = async () => {
    if (typeof window === 'undefined') return [];
    try {
        const response = await fetch('/api/news');
        if (!response.ok) return [];
        const data = await response.json();
        if (Array.isArray(data?.articles) && data.articles.length > 0) {
            return data.articles.map((article, index) => {
                const title = article?.title || 'Career Update';
                const summary = article?.summary || title;
                const category = categorizeNews(title, summary);
                return {
                    ...article,
                    id: article?.id || `proxy-${index}-${Date.now()}`,
                    category,
                    title,
                    summary,
                    image: article?.image || getEmojiForCategory(category),
                };
            });
        }
        return [];
    } catch {
        return [];
    }
};

// Main function to fetch all news
export const fetchAllCareerNews = async () => {
    try {
        const proxyArticles = await fetchProxyCareerNews();
        if (proxyArticles.length > 0) {
            return proxyArticles;
        }

        // Try GNews first (usually most reliable)
        const gnewsArticles = await fetchGNewsCareerNews();
        if (gnewsArticles.length > 0) {
            return gnewsArticles;
        }

        // Fallback to NewsAPI
        const newsapiArticles = await fetchNewsAPICareerNews();
        if (newsapiArticles.length > 0) {
            return newsapiArticles;
        }

        // Fallback to NewsData
        const newsdataArticles = await fetchNewsDataCareerNews();
        if (newsdataArticles.length > 0) {
            return newsdataArticles;
        }

        // If all fail, return empty array (component will use mock data)
        return [];
    } catch (error) {
        console.error('Error fetching career news:', error);
        return [];
    }
};

let inFlightNewsFetch = null;

// Fetch news with caching (to avoid hitting API limits)
export const fetchCareerNewsWithCache = async () => {
    const cacheKey = 'career_news_cache';
    const cacheTimeKey = 'career_news_cache_time';
    const cacheValidityMinutes = 60;
    const hasStorage = typeof localStorage !== 'undefined';

    let expiredCache = null;

    if (hasStorage) {
        try {
            const cachedData = localStorage.getItem(cacheKey);
            const cacheTime = localStorage.getItem(cacheTimeKey);

            if (cachedData) {
                const parsed = JSON.parse(cachedData);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const cacheAge = Date.now() - parseInt(cacheTime || '0', 10);
                    const cacheValidityMs = cacheValidityMinutes * 60 * 1000;
                    if (!Number.isNaN(cacheAge) && cacheAge < cacheValidityMs) {
                        return parsed;
                    }
                    expiredCache = parsed;
                }
            }
        } catch {
            clearNewsCache();
        }
    }

    if (!inFlightNewsFetch) {
        inFlightNewsFetch = fetchAllCareerNews().finally(() => {
            inFlightNewsFetch = null;
        });
    }

    try {
        const freshNews = await inFlightNewsFetch;
        if (Array.isArray(freshNews) && freshNews.length > 0) {
            if (hasStorage) {
                try {
                    localStorage.setItem(cacheKey, JSON.stringify(freshNews));
                    localStorage.setItem(cacheTimeKey, Date.now().toString());
                } catch {
                    // ignore storage quota failures
                }
            }
            return freshNews;
        }
    } catch (error) {
        console.error('Error in fetchCareerNewsWithCache:', error);
    }

    return expiredCache || [];
};

// Clear cache manually
export const clearNewsCache = () => {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.removeItem('career_news_cache');
        localStorage.removeItem('career_news_cache_time');
    } catch {
        // ignore storage errors
    }
};

export default {
    fetchAllCareerNews,
    fetchCareerNewsWithCache,
    clearNewsCache,
    fetchGNewsCareerNews,
    fetchNewsAPICareerNews,
    fetchNewsDataCareerNews
};