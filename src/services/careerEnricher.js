// Career Enrichment Service - Industry Insights, Recruiters, AI Future-Proof Index, and Calendar Sync

const hasWord = (text, word) => new RegExp(`\\b${word}\\b`, 'i').test(text);

/**
 * Maps career categories to top hiring companies & recruiters
 */
export const getTopRecruiters = (career) => {
  if (!career) return ['Leading Industry Leaders', 'Top Global Tech Hubs'];
  if (career.topRecruiters && Array.isArray(career.topRecruiters) && career.topRecruiters.length > 0) {
    return career.topRecruiters;
  }

  const name = (career.name || '').toLowerCase();
  const domain = (career.domainName || career.domainKey || '').toLowerCase();

  if (hasWord(name, 'ai') || name.includes('machine learning') || name.includes('data scien') || name.includes('deep learning') || name.includes('artificial intelligence')) {
    return ['Google DeepMind', 'Microsoft Azure', 'Amazon AWS', 'NVIDIA', 'OpenAI', 'Meta', 'TCS Research'];
  }
  if (name.includes('software') || name.includes('full stack') || name.includes('cloud') || name.includes('devops') || name.includes('cyber') || name.includes('robotics') || domain.includes('engineer')) {
    return ['Google', 'Microsoft', 'Amazon', 'Adobe', 'Oracle', 'Cisco', 'Infosys', 'Wipro'];
  }
  if (name.includes('doctor') || name.includes('surgeon') || name.includes('mbbs') || name.includes('medic') || name.includes('nurs') || name.includes('dentist') || name.includes('pharma') || name.includes('physio')) {
    return ['AIIMS', 'Apollo Hospitals', 'Fortis Healthcare', 'Max Healthcare', 'Medanta', 'Manipal Hospitals'];
  }
  if (name.includes('scientist') || name.includes('physicist') || name.includes('chemist') || name.includes('biologist') || name.includes('research') || name.includes('astron')) {
    return ['ISRO', 'DRDO', 'BARC', 'CSIR Labs', 'TIFR', 'IISc Research Centres'];
  }
  if (name.includes('law') || name.includes('judge') || name.includes('legal') || name.includes('advocate') || name.includes('magistrate') || domain.includes('law')) {
    return ['Cyril Amarchand Mangaldas', 'Shardul Amarchand', 'Khaitan & Co', 'Trilegal', 'AZB & Partners', 'Supreme Court Bar'];
  }
  if (name.includes('bank') || name.includes('finance') || hasWord(name, 'ca') || name.includes('chartered accountant') || name.includes('accountant') || name.includes('invest') || domain.includes('commerce')) {
    return ['Goldman Sachs', 'J.P. Morgan', 'Morgan Stanley', 'Deloitte', 'EY', 'PwC', 'HDFC Bank', 'KPMG'];
  }
  if (name.includes('civil') || name.includes('ias') || name.includes('ips') || name.includes('ifs') || name.includes('defence') || name.includes('army') || name.includes('navy') || name.includes('air force') || domain.includes('govt') || domain.includes('government')) {
    return ['Union Public Service Commission (UPSC)', 'State Public Service Commissions', 'NITI Aayog', 'DRDO', 'ISRO'];
  }
  if (name.includes('design') || hasWord(name, 'ui') || hasWord(name, 'ux') || name.includes('animat') || name.includes('fashion') || name.includes('architect')) {
    return ['Figma', 'Adobe', 'CRED', 'Swiggy', 'Zomato', 'Tata Elxsi', 'Ogilvy', 'Disney India'];
  }
  if (name.includes('journal') || name.includes('media') || name.includes('film') || name.includes('psycholog') || name.includes('social work') || domain.includes('arts')) {
    return ['The Hindu Group', 'Times Network', 'Netflix India', 'Penguin Random House', 'UNESCO', 'Fortis Mental Health'];
  }
  if (name.includes('teach') || name.includes('professor') || name.includes('educat') || domain.includes('education')) {
    return ['IITs & NITs', 'Central Universities (DU/JNU)', 'Kendriya Vidyalaya Sangathan', 'NCERT', 'Khan Academy India'];
  }
  if (name.includes('sport') || name.includes('fitness') || name.includes('trainer') || name.includes('athlete') || domain.includes('sports')) {
    return ['Sports Authority of India (SAI)', 'Cult.fit', 'Gold\'s Gym India', 'JSW Sports', 'BCCI / National Federations'];
  }

  return ['Top Multinational Corporates', 'Fortune 500 Enterprises', 'Leading Government & Private Labs'];
};

/**
 * Calculates automation-resistance / future-proof index (0 - 100%)
 */
export const getFutureProofScore = (career) => {
  if (!career) return 92;
  if (career.futureProofScore) return career.futureProofScore;

  const name = (career.name || '').toLowerCase();
  let baseScore = 90;

  if (name.includes('doctor') || name.includes('surgeon') || name.includes('healthcare') || name.includes('dentist')) baseScore = 97;
  else if (hasWord(name, 'ai') || name.includes('machine learning') || name.includes('cyber')) baseScore = 98;
  else if (name.includes('research') || name.includes('biotech') || name.includes('scientist')) baseScore = 95;
  else if (name.includes('creative') || name.includes('design') || hasWord(name, 'art')) baseScore = 91;
  else if (name.includes('lawyer') || name.includes('judge') || name.includes('advocate')) baseScore = 93;
  else if (name.includes('manager') || name.includes('consultant')) baseScore = 89;
  else if (name.includes('developer') || name.includes('engineer')) baseScore = 94;

  // Add subtle deterministic variance based on name length
  const variance = (name.length % 5) - 2;
  return Math.min(99, Math.max(82, baseScore + variance));
};

/**
 * Returns typical work style (Remote, Hybrid, On-site)
 */
export const getWorkFlexibility = (career) => {
  if (!career) return 'Flexible Hybrid';
  if (career.workFlexibility) return career.workFlexibility;

  const name = (career.name || '').toLowerCase();
  const domain = (career.domainName || career.domainKey || '').toLowerCase();

  if (name.includes('doctor') || name.includes('dentist') || name.includes('surgeon') || name.includes('nurse') || name.includes('pilot') || name.includes('trainer') || name.includes('athlete')) {
    return '100% On-Site / Clinical';
  }
  if (name.includes('civil') || name.includes('police') || name.includes('court') || name.includes('air force') || name.includes('army') || name.includes('navy') || domain.includes('govt') || domain.includes('government')) {
    return 'On-Site / Field Work';
  }
  if (name.includes('software') || hasWord(name, 'ai') || name.includes('cloud') || name.includes('data scien') || name.includes('writer') || hasWord(name, 'ux')) {
    return 'Global Remote & Flexible';
  }

  return 'Flexible Hybrid (Office + Remote)';
};

const escapeICSText = (text) =>
  String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

/**
 * Generates an iCalendar (.ics) format string for career entrance exams and milestones
 */
export const generateCalendarICS = (career) => {
  const careerName = career?.name || 'Career Milestone';
  const exams = Array.isArray(career?.entranceExams) && career.entranceExams.length > 0
    ? career.entranceExams
    : ['Registration & Application Deadline', 'Entrance Examination Day'];

  const now = new Date();
  const formatDateICS = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const events = exams.map((exam, idx) => {
    const eventStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 30 + idx * 45, 3, 30, 0));
    const eventEnd = new Date(eventStart.getTime() + 3 * 60 * 60 * 1000);
    const safeExam = escapeICSText(exam);
    const safeCareer = escapeICSText(careerName);

    return [
      'BEGIN:VEVENT',
      `UID:cognitrail-${now.getTime()}-${idx}@cognitrail.ai`,
      `DTSTAMP:${formatDateICS(now)}`,
      `DTSTART:${formatDateICS(eventStart)}`,
      `DTEND:${formatDateICS(eventEnd)}`,
      `SUMMARY:🎯 Cognitrail: ${safeExam} for ${safeCareer}`,
      `DESCRIPTION:Target entrance exam reminder & preparation milestone for ${safeCareer}. Prepare syllabus\\, practice mock tests\\, and confirm official dates on Cognitrail.`,
      `LOCATION:Authorized Examination Centers / All India`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-P2D',
      'ACTION:DISPLAY',
      `DESCRIPTION:Reminder: ${safeExam} for ${safeCareer} in 2 days!`,
      'END:VALARM',
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cognitrail AI//Career Pathfinder Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');
};

/**
 * Triggers native browser download for the .ics calendar file
 */
export const downloadCalendarICS = (career) => {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const icsContent = generateCalendarICS(career);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fileName = `Cognitrail_Exams_${(career?.name || 'Career').replace(/\s+/g, '_')}.ics`;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
