// AI Career Advisor Service
// Handles all AI-powered career guidance using OpenAI GPT-4 or Google Gemini

import { CAREER_DATABASE as careerDatabase } from '../data/careerDatabase.js';
import { callAICompletion } from './aiClient.js';

// System prompt for AI advisor
const SYSTEM_PROMPT = `You are an expert career counselor AI with deep knowledge of:
- 150+ career paths and industries
- Educational requirements and pathways
- Salary trends and market analysis
- Interview and negotiation strategies
- Career transitions and skill development
- Resume optimization and personal branding
- Industry trends and future job market predictions
- Student exam preparation (JEE, NEET, CAT, etc.)

You provide:
✅ Personalized career recommendations based on user profile
✅ Realistic salary information with growth potential
✅ Resume feedback and optimization tips
✅ Interview preparation strategies
✅ Career transition guidance
✅ Skill gap analysis
✅ Industry insights and job market trends
✅ Negotiation strategies and tips

Always be encouraging, practical, and data-driven. Ask clarifying questions to understand user needs better.`;

class AICareerAdvisor {
    /**
     * Main method to get AI-powered career advice
     * @param {string} userQuery - User's question or request
     * @param {object} userProfile - User's profile data
     * @param {string} conversationContext - Previous messages for context
     * @returns {Promise<string>} - AI generated response
     */
    async getCareerAdvice(userQuery, userProfile = {}, conversationContext = []) {
        try {
            const context = this.buildContext(userProfile);
            const messages = this.buildMessages(userQuery, context, conversationContext);
            return await callAICompletion(messages, { temperature: 0.7, maxTokens: 1000 });
        } catch (error) {
            console.error('AI Career Advisor Error:', error);
            return this.getFallbackResponse(userQuery);
        }
    }

    /**
     * Build context from user profile and career database
     */
    buildContext(userProfile) {
        const profile = userProfile && typeof userProfile === 'object' ? userProfile : {};
        const interests = Array.isArray(profile.interests) ? profile.interests : [];
        const skills = Array.isArray(profile.skills) ? profile.skills : [];

        const profileInfo = interests.length > 0
            ? `User Interests: ${interests.join(', ')}\n`
            : '';

        const skillsInfo = skills.length > 0
            ? `User Skills: ${skills.join(', ')}\n`
            : '';

        const educationInfo = profile.education
            ? `Education: ${profile.education}\n`
            : '';

        const careerFocusInfo = profile.careerGoal
            ? `Career Goal: ${profile.careerGoal}\n`
            : '';

        return `${profileInfo}${skillsInfo}${educationInfo}${careerFocusInfo}
Career Database: 150+ careers with salary, education, and skill requirements
Available Resources: College Finder, Career Quiz, Interview Prep, Resume Analysis
Industry Trends: Tech, AI/ML, Healthcare, Data Science, Cybersecurity growing rapidly`;
    }

    /**
     * Build message array for API calls
     */
    buildMessages(userQuery, context, conversationContext) {
        const messages = [
            {
                role: 'system',
                content: SYSTEM_PROMPT
            }
        ];

        // Add previous conversation messages
        if (Array.isArray(conversationContext)) {
            conversationContext.forEach(msg => {
                if (msg && msg.text) {
                    messages.push({
                        role: msg.type === 'user' ? 'user' : 'assistant',
                        content: String(msg.text)
                    });
                }
            });
        }

        // Add current query with context
        messages.push({
            role: 'user',
            content: `${context}\n\nUser Query: ${String(userQuery || '')}`
        });

        return messages;
    }

    /**
     * Fallback response when API is unavailable - searches local CAREER_DATABASE intelligently
     */
    getFallbackResponse(userQuery) {
        const safeQuery = typeof userQuery === 'string' ? userQuery.trim() : '';
        const queryLower = safeQuery.toLowerCase();
        const stopWords = new Set(['tell', 'about', 'what', 'which', 'where', 'when', 'how', 'need', 'want', 'career', 'careers', 'path', 'paths', 'should', 'best', 'good', 'with', 'for', 'the', 'and', 'into', 'from', 'become']);
        const tokens = queryLower
            .split(/[^a-z0-9+/]+/)
            .filter(tok => tok.length >= 2 && !stopWords.has(tok));

        let scoredMatches = [];

        if (queryLower) {
            Object.values(careerDatabase || {}).forEach(domain => {
                (domain?.subFields || []).forEach(subField => {
                    (subField?.careers || []).forEach(career => {
                        const nameLower = (career.name || '').toLowerCase();
                        const descLower = (career.description || '').toLowerCase();
                        const skillsList = Array.isArray(career.skills) ? career.skills.map(s => s.toLowerCase()) : [];

                        let score = 0;
                        if (nameLower.includes(queryLower)) score += 10;
                        if (descLower.includes(queryLower)) score += 4;
                        if (skillsList.some(s => s.includes(queryLower))) score += 6;

                        tokens.forEach(tok => {
                            if (nameLower.includes(tok)) score += 5;
                            if (skillsList.some(s => s.includes(tok))) score += 3;
                            if (descLower.includes(tok)) score += 1;
                        });

                        if (score > 0) {
                            scoredMatches.push({ career, score });
                        }
                    });
                });
            });
        }

        scoredMatches.sort((a, b) => b.score - a.score);

        if (scoredMatches.length > 0) {
            const topMatch = scoredMatches[0].career;
            const colleges = Array.isArray(topMatch.topColleges)
                ? topMatch.topColleges.map(c => typeof c === 'string' ? c : c.name).filter(Boolean).slice(0, 3)
                : [];
            return `🎯 **Found Career Match for "${safeQuery}"**:

### **${topMatch.name}**
${topMatch.description}

💰 **Salary Range**: ${topMatch.salaryRange}
🎓 **Education Required**: ${topMatch.education}
🧠 **Key Skills**: ${(topMatch.skills || []).slice(0, 5).join(', ')}

${colleges.length > 0 ? `🏛️ **Top Colleges**: ${colleges.join(', ')}` : ''}

💡 *Take our AI Career Quiz or check out the Career Explorer for full interactive roadmaps!*`;
        }

        return `I received your question${safeQuery ? `: "${safeQuery}"` : ''}\n\n📝 Here are immediate resources available in Cognitrail:\n\n1. **Take AI Career Quiz** - 10 questions to find your ideal field\n2. **Explore Career Pathways** - Filter by technology, engineering, medicine, arts & more\n3. **College Finder** - 140+ top institutions with ratings & fees\n4. **Skills Gap Analyzer** - Compare your current skills against target roles\n5. **Resume & Interview Simulator** - Prepare with real-time feedback\n\n*(Configure VITE_GEMINI_API_KEY or VITE_OPENAI_API_KEY in .env for custom live generative responses)*`;
    }
}

export const aiAdvisor = new AICareerAdvisor();

