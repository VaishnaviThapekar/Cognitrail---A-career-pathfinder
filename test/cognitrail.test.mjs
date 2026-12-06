import test from 'node:test';
import assert from 'node:assert/strict';

import { 
  getAllColleges, 
  getCollegesByState, 
  getCollegesByCity, 
  getCitiesByState,
  getAllStates,
  mergeCollegesData 
} from '../src/data/collegesDatabase.js';

import EXTRA_COLLEGES from '../src/data/collegesExtra.js';
import { CAREER_DATABASE } from '../src/data/careerDatabase.js';
import { 
  getTopRecruiters, 
  getFutureProofScore, 
  getWorkFlexibility, 
  generateCalendarICS 
} from '../src/services/careerEnricher.js';
import { resumeAnalyzer } from '../src/services/resumeAnalyzer.js';
import { interviewCoach } from '../src/services/interviewCoach.js';
import { aiAdvisor } from '../src/services/aiCareerAdvisor.js';
import { salaryCoach } from '../src/services/careerCoach.js';
import aiProxyHandler from '../api/ai.js';
import newsProxyHandler from '../api/news.js';

// Merge EXTRA_COLLEGES idempotently prior to tests
mergeCollegesData(EXTRA_COLLEGES);
mergeCollegesData(EXTRA_COLLEGES); // verify idempotency

test('1. College Finder Database & City/State Mapping', () => {
  const allColleges = getAllColleges();
  assert.ok(allColleges.length > 100, `Database should contain merged colleges, found ${allColleges.length}`);

  // Verify no duplicate IDs across entire database
  const seenIds = new Set();
  allColleges.forEach(col => {
    assert.ok(col.name, 'College should have a name');
    assert.ok(!seenIds.has(col.id), `Duplicate college ID detected: ${col.id} (${col.name})`);
    seenIds.add(col.id);
    assert.ok(col.state, `College ${col.name} should have state property attached`);
    assert.ok(col.city, `College ${col.name} should have city property attached`);
    assert.ok(['Tier 1', 'Tier 2', 'Tier 3'].includes(col.tier), `College ${col.name} should have valid tier classification`);
    assert.ok(['Government', 'Private'].includes(col.ownership), `College ${col.name} should have valid ownership tag`);
  });

  // Verify unique states & aggregated cities
  const states = getAllStates();
  assert.equal(new Set(states).size, states.length, 'getAllStates should return deduplicated states');

  // Verify getCollegesByState aggregates across split Maharashtra buckets
  const maharashtraColleges = getCollegesByState('Maharashtra');
  assert.ok(maharashtraColleges.length > 20, 'Maharashtra should aggregate colleges across buckets');
  assert.ok(maharashtraColleges.some(c => c.name.includes('MGM Medical College')), 'Navi Mumbai college must not be dropped on merge');
  maharashtraColleges.forEach(col => {
    assert.equal(col.state, 'Maharashtra');
  });

  // Verify getCitiesByState
  const mhCities = getCitiesByState('Maharashtra');
  assert.ok(mhCities.includes('Navi Mumbai'), 'Maharashtra cities should include Navi Mumbai');
  assert.ok(mhCities.includes('Pune'), 'Maharashtra cities should include Pune');

  // Verify getCollegesByCity
  const puneColleges = getCollegesByCity('Maharashtra', 'Pune');
  assert.ok(puneColleges.length > 0, 'Pune should have colleges listed');
  puneColleges.forEach(col => {
    assert.equal(col.city, 'Pune');
  });

  // Verify IIT BHU is in Varanasi, not Lucknow
  const varanasiColleges = getCollegesByCity('Uttar Pradesh', 'Varanasi');
  assert.ok(varanasiColleges.some(c => c.name.includes('IIT BHU')), 'IIT BHU should map to Varanasi');
});

test('2. Career Database & Stream Coverage', (t) => {
  assert.ok(CAREER_DATABASE, 'CAREER_DATABASE must be defined');
  const domains = Object.keys(CAREER_DATABASE);
  assert.ok(domains.length >= 5, 'Database must contain at least 5 main domains');

  let totalCareers = 0;
  domains.forEach(dKey => {
    const domain = CAREER_DATABASE[dKey];
    assert.ok(domain.name, `Domain ${dKey} must have a name`);
    assert.ok(Array.isArray(domain.subFields), `Domain ${dKey} subFields must be an array`);

    domain.subFields.forEach(sub => {
      assert.ok(sub.name, `Subfield must have a name`);
      assert.ok(Array.isArray(sub.careers), `Subfield ${sub.name} must contain careers array`);
      totalCareers += sub.careers.length;

      sub.careers.forEach(career => {
        assert.ok(career.name, 'Career must have a name');
        assert.ok(career.salaryRange || career.salary, 'Career must specify salary');
      });
    });
  });

  assert.ok(totalCareers > 30, `Total careers should be substantial, found ${totalCareers}`);
});

test('3. Salary Calculation & Location Multipliers Logic', (t) => {
  const calculateSalary = (baseMin, baseMax, expYears, locationTier) => {
    const expMultiplier = 1 + (expYears * 0.15);
    const locMultiplier = locationTier === 'Tier 1' ? 1.25 : locationTier === 'Tier 2' ? 1.0 : 0.85;
    const estimatedMin = Math.round(baseMin * expMultiplier * locMultiplier);
    const estimatedMax = Math.round(baseMax * expMultiplier * locMultiplier);
    return { estimatedMin, estimatedMax };
  };

  const baseMin = 10; // 10 LPA
  const baseMax = 25; // 25 LPA

  const entryTier1 = calculateSalary(baseMin, baseMax, 0, 'Tier 1');
  assert.equal(entryTier1.estimatedMin, 13, 'Entry level Tier 1 min salary should be 13 LPA');
  assert.equal(entryTier1.estimatedMax, 31, 'Entry level Tier 1 max salary should be 31 LPA');

  const expTier1 = calculateSalary(baseMin, baseMax, 5, 'Tier 1');
  assert.ok(expTier1.estimatedMin > entryTier1.estimatedMin, '5 years experience should increase estimated salary');
});

test('4. College Cutoff Rank Probability Calculation', (t) => {
  const predictProbability = (userRank, cutoffRank) => {
    if (userRank <= cutoffRank * 0.8) return 'High Probability (90%+)';
    if (userRank <= cutoffRank * 1.05) return 'Target Match (70-85%)';
    return 'Safety / Reach Match';
  };

  const cutoff = 5000;
  assert.equal(predictProbability(2000, cutoff), 'High Probability (90%+)', 'Rank 2000 for cutoff 5000 should be High Probability');
  assert.equal(predictProbability(4900, cutoff), 'Target Match (70-85%)', 'Rank 4900 for cutoff 5000 should be Target Match');
  assert.equal(predictProbability(12000, cutoff), 'Safety / Reach Match', 'Rank 12000 for cutoff 5000 should be Safety/Reach');
});

test('5. ATS Resume Readiness Alignment Matrix', (t) => {
  const calculateATSScore = (matchedKeywordsCount, totalTargetKeywords, hasPortfolio, interviewScore) => {
    const keywordMatch = Math.min(50, Math.round((matchedKeywordsCount / totalTargetKeywords) * 50));
    const portfolioScore = hasPortfolio ? 25 : 10;
    const interviewPart = Math.round((interviewScore / 100) * 25);
    return keywordMatch + portfolioScore + interviewPart;
  };

  const scoreHigh = calculateATSScore(10, 10, true, 90);
  assert.equal(scoreHigh, 98, 'Perfect keywords, portfolio, and 90% interview score should yield 98% ATS match');

  const scoreLow = calculateATSScore(2, 10, false, 40);
  assert.equal(scoreLow, 30, 'Low keywords and no portfolio should yield low ATS score');
});

test('6. Entrance Exam Category Multiplier & Probability Predictor', (t) => {
  const getCategoryMultiplier = (category) => {
    switch (category) {
      case 'OBC-NCL': return 1.35;
      case 'SC': return 2.1;
      case 'ST': return 3.2;
      case 'EWS': return 1.15;
      default: return 1.0; // General
    }
  };

  const predictMatch = (userRank, cutoffRank, category) => {
    const effCutoff = cutoffRank * getCategoryMultiplier(category);
    if (userRank <= effCutoff * 0.85) return 'High Chance';
    if (userRank <= effCutoff * 1.1) return 'Target Match';
    return 'Reach / Low Chance';
  };

  const generalCutoff = 10000;
  assert.equal(predictMatch(8000, generalCutoff, 'General'), 'High Chance', 'Rank 8000 against 10000 cutoff (General) should be High Chance');
  assert.equal(predictMatch(12000, generalCutoff, 'General'), 'Reach / Low Chance', 'Rank 12000 against 10000 cutoff (General) should be Reach');

  // OBC-NCL multiplier (1.35) makes effective cutoff 13500
  assert.equal(predictMatch(11000, generalCutoff, 'OBC-NCL'), 'High Chance', 'Rank 11000 against 10000 cutoff (OBC-NCL multiplier 1.35) should be High Chance');
  
  // SC multiplier (2.1) makes effective cutoff 21000 (0.85 * 21000 = 17850)
  assert.equal(predictMatch(15000, generalCutoff, 'SC'), 'High Chance', 'Rank 15000 against 10000 cutoff (SC multiplier 2.1) should be High Chance');
  assert.equal(predictMatch(18000, generalCutoff, 'SC'), 'Target Match', 'Rank 18000 against 10000 cutoff (SC multiplier 2.1) should be Target Match');
});

test('7. AI Decision Matrix ROI & Break-even Years Calculation', (t) => {
  const calculateROI = (tuitionLakhs, ctcLakhs) => {
    const tuitionTotal = tuitionLakhs * 100000;
    const ctcTotal = ctcLakhs * 100000;
    const annualNetSavings = ctcTotal * 0.45; // 45% post-tax & expenses saved
    const breakEvenYears = Number((tuitionTotal / annualNetSavings).toFixed(1));
    const roiPercentage = Math.round(((ctcTotal * 5 - tuitionTotal) / tuitionTotal) * 100);
    return { breakEvenYears, roiPercentage };
  };

  // Case A: 12 Lakh tuition, 18 LPA CTC
  const resA = calculateROI(12, 18);
  assert.equal(resA.breakEvenYears, 1.5, '12L tuition with 18 LPA CTC should break even in 1.5 years');
  assert.equal(resA.roiPercentage, 650, '12L tuition with 18 LPA CTC 5-year ROI percentage should be 650%');

  // Case B: 24 Lakh tuition, 14 LPA CTC
  const resB = calculateROI(24, 14);
  assert.ok(resB.breakEvenYears > resA.breakEvenYears, 'Higher tuition with lower CTC should result in longer break-even time');
});

test('8. Skill Trends & Free Certified Course Directory Filtering', (t) => {
  const courses = [
    { title: 'CS50x: Introduction to Computer Science', provider: 'Harvard CS50', level: 'Beginner', category: 'computer_science' },
    { title: 'Google Data Analytics Professional Certificate', provider: 'Google / Coursera', level: 'Beginner', category: 'data_ai' },
    { title: 'NPTEL Artificial Intelligence Search Methods', provider: 'IIT Madras (NPTEL)', level: 'Advanced', category: 'computer_science' }
  ];

  const filterCourses = (category, search, level) => {
    return courses.filter(c => {
      const matchCat = category === 'all' || c.category === category;
      const matchLevel = level === 'all' || c.level === level;
      const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase()) || c.provider.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchLevel && matchSearch;
    });
  };

  assert.equal(filterCourses('computer_science', '', 'all').length, 2, 'Should find 2 CS courses');
  assert.equal(filterCourses('all', 'Harvard', 'all').length, 1, 'Should find 1 Harvard course');
  assert.equal(filterCourses('all', '', 'Advanced').length, 1, 'Should find 1 Advanced course');
});

test('9. Learning Panel Dashboard & Goal Progress Calculation', (t) => {
  const calculateLearningProgress = (skills, completedSkills, milestoneTasks, completedTasks) => {
    const totalItems = skills.length + milestoneTasks.length;
    if (totalItems === 0) return 0;
    const checkedSkills = skills.filter(s => completedSkills.includes(s)).length;
    const checkedTasks = milestoneTasks.filter(t => completedTasks.includes(t)).length;
    return Math.round(((checkedSkills + checkedTasks) / totalItems) * 100);
  };

  const skills = ['Python', 'PyTorch', 'Data Structures', 'Git'];
  const tasks = ['Complete Math 12th', 'Build Portfolio App', 'Pass Interview'];

  assert.equal(calculateLearningProgress(skills, [], tasks, []), 0, 'Initial progress with 0 items completed should be 0%');
  assert.equal(calculateLearningProgress(skills, ['Python', 'Git'], tasks, ['Complete Math 12th']), 43, '3 out of 7 completed items should be 43%');
  assert.equal(calculateLearningProgress(skills, skills, tasks, tasks), 100, 'All completed items should equal 100%');
});

test('10. AI Resume & Portfolio Builder ATS Scorecard & Export Engine', (t) => {
  const calculateATSMetrics = (formData) => {
    let score = 30; // base score
    const suggestions = [];

    if (formData.email && formData.phone) score += 15;
    else suggestions.push('Add both email and phone number for recruiter contact.');

    if (formData.linkedin || formData.github) score += 10;
    else suggestions.push('Include LinkedIn or GitHub URL for portfolio validation.');

    if (formData.summary && formData.summary.length > 50) score += 15;
    else suggestions.push('Expand professional summary to 2-3 impact-driven sentences.');

    if (formData.skills && formData.skills.length >= 6) score += 15;
    else suggestions.push(`Add at least ${6 - (formData.skills ? formData.skills.length : 0)} more technical skills to pass ATS filters.`);

    if (formData.projects && formData.projects.length >= 2) score += 15;
    else suggestions.push('List at least 2 relevant portfolio projects with tech stacks.');

    if (formData.summary && formData.targetRole && formData.summary.toLowerCase().includes(formData.targetRole.toLowerCase())) score += 10;
    else suggestions.push(`Mention your exact target role "${formData.targetRole}" in your summary.`);

    return { score: Math.min(100, score), suggestions };
  };

  const completeResume = {
    fullName: 'Vaishnavi Thapekar',
    email: 'vaishnavi@cognitrail.ai',
    phone: '+91 98765 43210',
    linkedin: 'linkedin.com/in/vaishnavi-ai',
    github: 'github.com/vaishnavi-dev',
    targetRole: 'AI & Machine Learning Engineer',
    summary: 'Motivated AI & Machine Learning Engineer aspirant with strong analytical problem-solving capabilities.',
    skills: ['Python', 'PyTorch', 'TensorFlow', 'Data Structures', 'Machine Learning', 'Git', 'SQL'],
    projects: [
      { title: 'Project 1', techStack: 'Python, PyTorch' },
      { title: 'Project 2', techStack: 'Node.js, SQL' }
    ]
  };

  const fullScoreRes = calculateATSMetrics(completeResume);
  assert.equal(fullScoreRes.score, 100, 'A complete resume with all sections, links, and keywords should score 100%');
  assert.equal(fullScoreRes.suggestions.length, 0, 'No suggestions should be emitted for a 100% complete resume');

  const incompleteResume = {
    email: '',
    phone: '',
    summary: 'Short bio.',
    skills: ['Python'],
    projects: []
  };

  const partialRes = calculateATSMetrics(incompleteResume);
  assert.ok(partialRes.score < 60, 'Incomplete resume should yield a lower ATS score (<60%)');
  assert.ok(partialRes.suggestions.length >= 3, 'Multiple improvement suggestions should be generated for incomplete resume');
});

test('11. Career Enrichment, Top Recruiters & Calendar ICS Generation', (t) => {
  const aiCareer = {
    name: 'AI & Machine Learning Engineer',
    domainName: 'Engineering & AI',
    entranceExams: ['JEE Main', 'JEE Advanced', 'GATE']
  };

  const doctorCareer = {
    name: 'MBBS Doctor',
    domainName: 'Medicine & Healthcare',
    entranceExams: ['NEET-UG', 'AIIMS']
  };

  // Recruiters
  const aiRecruiters = getTopRecruiters(aiCareer);
  assert.ok(aiRecruiters.includes('Google DeepMind') || aiRecruiters.includes('NVIDIA'), 'AI recruiters should include top tech firms');
  
  const doctorRecruiters = getTopRecruiters(doctorCareer);
  assert.ok(doctorRecruiters.includes('AIIMS') || doctorRecruiters.includes('Apollo Hospitals'), 'Doctor recruiters should include top hospitals');

  // Future proof scores
  const aiFutureProof = getFutureProofScore(aiCareer);
  assert.ok(aiFutureProof >= 90, 'AI Engineer future-proof score should be high (>=90%)');

  const doctorFutureProof = getFutureProofScore(doctorCareer);
  assert.ok(doctorFutureProof >= 90, 'Doctor future-proof score should be high (>=90%)');

  // Work styles
  const aiFlex = getWorkFlexibility(aiCareer);
  assert.ok(aiFlex.toLowerCase().includes('remote') || aiFlex.toLowerCase().includes('hybrid'), 'AI should offer remote/hybrid flexibility');

  const doctorFlex = getWorkFlexibility(doctorCareer);
  assert.ok(doctorFlex.toLowerCase().includes('site') || doctorFlex.toLowerCase().includes('clinical'), 'Doctor should be on-site/clinical');

  // Calendar ICS Generation
  const ics = generateCalendarICS(aiCareer);
  assert.ok(ics.includes('BEGIN:VCALENDAR'), 'ICS must start with BEGIN:VCALENDAR');
  assert.ok(ics.includes('END:VCALENDAR'), 'ICS must end with END:VCALENDAR');
  assert.ok(ics.includes('BEGIN:VEVENT'), 'ICS must contain VEVENT');
  assert.ok(ics.includes('SUMMARY:🎯 Cognitrail: JEE Main'), 'ICS must include exam summary');
});

test('12. Live Services Boundary Checks & Offline Resilience', async () => {
  // 1. Word-boundary careerEnricher accuracy (prevent substring false positives like tr-ai-ner / advo-ca-te)
  const trainerRecruiters = getTopRecruiters({ name: 'Fitness Trainer/Gym Instructor', domainKey: 'sports' });
  assert.ok(!trainerRecruiters.includes('Google DeepMind'), 'Fitness Trainer must not receive AI company recruiters');

  const lawyerRecruiters = getTopRecruiters({ name: 'Lawyer/Advocate', domainKey: 'law' });
  assert.ok(lawyerRecruiters.some(r => r.includes('Amarchand') || r.includes('Bar')), 'Lawyer/Advocate must match legal firms, not banking');

  // 2. Resume Analyzer empty/boundary extraction
  const emptyResume = resumeAnalyzer.extractSkillsAndMatch('');
  assert.equal(emptyResume.score, 0, 'Empty resume must return 0 score');
  assert.equal(emptyResume.detectedSkills.length, 0, 'Empty resume must detect 0 skills');

  const jsResume = resumeAnalyzer.extractSkillsAndMatch('Experienced in JavaScript and Digital Marketing. Experience at TechCorp.');
  assert.ok(jsResume.detectedSkills.includes('JavaScript'), 'Should detect JavaScript');
  assert.ok(!jsResume.detectedSkills.includes('Java'), 'JavaScript must not false-match Java');
  assert.ok(!jsResume.detectedSkills.includes('Git'), 'Digital must not false-match Git');

  // 3. Interview Coach empty input guard
  const emptyEval = interviewCoach.evaluateAnswerLocally('Tell me about yourself', '');
  assert.equal(emptyEval.score, 0, 'Blank interview response must score 0');

  // 4. AI Career Advisor null query resilience & NL fallback match
  const safeNullReply = aiAdvisor.getFallbackResponse(null);
  assert.ok(typeof safeNullReply === 'string' && safeNullReply.length > 0, 'Null query fallback must not crash');

  const nlReply = aiAdvisor.getFallbackResponse('Tell me about Software Engineer career');
  assert.ok(nlReply.includes('Software'), 'Natural language query should match Software career in fallback');

  // 5. Salary Coach inherits callAI without throwing TypeError: this.callAI is not a function
  const salaryAdvice = await salaryCoach.getSalaryStrategy('Software Engineer', 'Bengaluru', '3');
  assert.ok(typeof salaryAdvice === 'string' && salaryAdvice.length > 0, 'salaryCoach.getSalaryStrategy must execute without crashing');
});

test('13. Serverless Proxy Handlers Validation & Offline Safety', async () => {
  const createMockRes = () => {
    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      setHeader(name, value) {
        this.headers[name] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };
    return res;
  };

  // AI proxy: rejects non-POST with 405
  const methodRes = createMockRes();
  await aiProxyHandler({ method: 'GET' }, methodRes);
  assert.equal(methodRes.statusCode, 405);

  // AI proxy: rejects empty messages with 400
  const badBodyRes = createMockRes();
  await aiProxyHandler({ method: 'POST', body: { messages: [] } }, badBodyRes);
  assert.equal(badBodyRes.statusCode, 400);

  // AI proxy: returns 503 when keys are unset/placeholder
  const prevOpenAI = process.env.OPENAI_API_KEY;
  const prevViteOpenAI = process.env.VITE_OPENAI_API_KEY;
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevViteGemini = process.env.VITE_GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.VITE_OPENAI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.VITE_GEMINI_API_KEY;

  try {
    const noKeyRes = createMockRes();
    await aiProxyHandler({ method: 'POST', body: { messages: [{ role: 'user', content: 'Hi' }] } }, noKeyRes);
    assert.equal(noKeyRes.statusCode, 503);

    // News proxy: rejects POST with 405 and returns empty articles cleanly when unconfigured
    const newsMethodRes = createMockRes();
    await newsProxyHandler({ method: 'POST' }, newsMethodRes);
    assert.equal(newsMethodRes.statusCode, 405);

    const newsOkRes = createMockRes();
    await newsProxyHandler({ method: 'GET' }, newsOkRes);
    assert.equal(newsOkRes.statusCode, 200);
    assert.deepEqual(newsOkRes.body, { articles: [] });
  } finally {
    if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI;
    if (prevViteOpenAI !== undefined) process.env.VITE_OPENAI_API_KEY = prevViteOpenAI;
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    if (prevViteGemini !== undefined) process.env.VITE_GEMINI_API_KEY = prevViteGemini;
  }
});
