// Resume Analysis Service
// Provides AI-powered resume feedback and optimization suggestions
import { callAICompletion } from './aiClient.js';

const RESUME_ANALYSIS_PROMPT = `You are an expert resume and career coach. Analyze the provided resume and provide:

1. **Overall Score** (out of 100)
2. **Key Strengths** - What's working well
3. **Critical Improvements** - Must-fix issues
4. **ATS Optimization** - Applicant Tracking System tips
5. **Impact Statements** - Make bullet points more compelling
6. **Skills Section Recommendations**
7. **Format & Structure** feedback
8. **Content Suggestions** for each section
9. **Action Items** - Specific improvements to make

Be specific, actionable, and encouraging. Use data and best practices from FAANG companies.`;

class ResumeAnalyzer {
    /**
     * Analyze resume and provide detailed feedback
     * @param {string} resumeText - Plain text or markdown resume content
     * @param {string} targetRole - Desired job role
     * @param {string} experience - Years of experience
     * @returns {Promise<object>} - Structured analysis with scores and recommendations
     */
    async analyzeResume(resumeText, targetRole = '', experience = '') {
        try {
            const query = `Please analyze this resume and provide detailed feedback for a ${targetRole || 'general'} role with ${experience || 'relevant'} experience:\n\n${resumeText}`;

            const messages = [
                {
                    role: 'system',
                    content: RESUME_ANALYSIS_PROMPT
                },
                {
                    role: 'user',
                    content: query
                }
            ];

            const analysis = await this.callAIAnalysis(messages);

            return {
                success: true,
                analysis: analysis,
                timestamp: new Date().toISOString(),
                targetRole: targetRole,
                experience: experience
            };
        } catch (error) {
            console.error('Resume Analysis Error:', error);
            return {
                success: false,
                error: error.message,
                fallbackAdvice: this.getResumeOptimizationTips()
            };
        }
    }

    /**
     * Get specific optimization tips for a resume section
     */
    async optimizeSection(sectionName, sectionContent, targetRole) {
        const query = `Improve this "${sectionName}" section for a ${targetRole} role:\n\n${sectionContent}\n\nProvide 3-5 specific improvements with examples.`;

        const messages = [
            {
                role: 'system',
                content: 'You are a resume optimization expert. Provide specific, actionable improvements.'
            },
            {
                role: 'user',
                content: query
            }
        ];

        try {
            return await this.callAIAnalysis(messages);
        } catch (error) {
            console.error('Section Optimization Error:', error);
            return this.getResumeOptimizationTips();
        }
    }

    /**
     * Generate ATS-optimized resume suggestions
     */
    async generateATSOptimizations(resumeText, jobDescription) {
        const query = `Compare this resume with the job description and suggest ATS optimizations:\n\nResume:\n${resumeText}\n\nJob Description:\n${jobDescription}\n\nProvide keyword recommendations and formatting suggestions.`;

        const messages = [
            {
                role: 'system',
                content: 'You are an ATS (Applicant Tracking System) expert. Help optimize resumes for better machine readability while maintaining human appeal.'
            },
            {
                role: 'user',
                content: query
            }
        ];

        try {
            return await this.callAIAnalysis(messages);
        } catch (error) {
            console.error('ATS Optimization Error:', error);
            return this.getResumeOptimizationTips();
        }
    }

    /**
     * Call AI for analysis
     */
    async callAIAnalysis(messages) {
        return await callAICompletion(messages, { temperature: 0.7, maxTokens: 2000 });
    }

    getResumeOptimizationTips() {
        return `📄 **Resume Optimization Tips:**

**Strong Action Verbs:** Developed, Implemented, Designed, Optimized, Delivered, Led, Managed

**Quantify Results:** 
❌ "Improved performance"
✅ "Improved system performance by 45%, reducing load time from 8s to 4.4s"

**Format Best Practices:**
✅ One page for <3 years experience
✅ Maximum 2 pages for senior roles
✅ Use consistent formatting
✅ Highlight key metrics

**Keywords Matter:**
✅ Match job description keywords
✅ Include relevant skills
✅ Use industry-specific terminology

**Sections to Include:**
1. Contact & Professional Summary
2. Experience (with metrics)
3. Skills (technical & soft)
4. Education
5. Certifications/Projects`;
    }

    /**
     * Local skill extraction & career database matching
     */
    extractSkillsAndMatch(resumeText) {
        const knownSkills = [
            'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'Python', 'Java', 'C++', 'C#', 'SQL', 'MySQL',
            'PostgreSQL', 'MongoDB', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git', 'HTML', 'CSS', 'Tailwind',
            'Machine Learning', 'Deep Learning', 'Data Analysis', 'Pandas', 'NumPy', 'Scikit-Learn', 'TensorFlow', 'PyTorch',
            'UI/UX', 'Figma', 'Photoshop', 'Illustrator', 'Cybersecurity', 'Networking', 'Linux', 'Agile', 'Scrum',
            'Project Management', 'Communication', 'Leadership', 'Problem Solving', 'Teamwork', 'Financial Analysis',
            'Marketing', 'SEO', 'Content Writing', 'Accounting', 'Legal Research', 'Public Speaking', 'Biology', 'Chemistry'
        ];

        const trimmed = typeof resumeText === 'string' ? resumeText.trim() : '';
        if (!trimmed) {
            return {
                score: 0,
                detectedSkills: [],
                wordCount: 0
            };
        }

        const detectedSkills = knownSkills.filter(skill => {
            const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const boundaryPrefix = /^[a-z0-9]/i.test(skill) ? '\\b' : '';
            const boundarySuffix = /[a-z0-9]$/i.test(skill) ? '\\b' : '';
            return new RegExp(`${boundaryPrefix}${escaped}${boundarySuffix}`, 'i').test(trimmed);
        });

        // Calculate score honestly based on length, skills & structure
        const wordCount = trimmed.split(/\s+/).length;
        const lengthScore = Math.min(30, Math.floor(wordCount / 10));
        const skillScore = Math.min(40, detectedSkills.length * 5);
        const textLower = trimmed.toLowerCase();
        const structureScore = textLower.includes('experience') || textLower.includes('education') ? 20 : 10;
        const totalScore = Math.min(98, lengthScore + skillScore + structureScore);

        return {
            score: totalScore,
            detectedSkills,
            wordCount
        };
    }
}

export const resumeAnalyzer = new ResumeAnalyzer();

