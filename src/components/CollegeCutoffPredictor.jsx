import React, { useState } from 'react';
import { Target, Search, CheckCircle2, Building2, MapPin, ExternalLink, Sparkles, TrendingUp, X } from 'lucide-react';

const SAMPLE_PREDICTIONS = {
  jee: [
    { name: 'IIT Bombay - Computer Science', maxRank: 350, cutoff: 'Rank 1 - 350', minPercentile: 99.9, location: 'Mumbai, MH', avgPackage: '₹28 LPA', link: 'https://www.iitb.ac.in' },
    { name: 'IIT Delhi - AI & Data Engineering', maxRank: 850, cutoff: 'Rank 350 - 850', minPercentile: 99.6, location: 'New Delhi', avgPackage: '₹26 LPA', link: 'https://home.iitd.ac.in' },
    { name: 'IIT Madras - Electrical Engineering', maxRank: 1400, cutoff: 'Rank 850 - 1400', minPercentile: 99.2, location: 'Chennai, TN', avgPackage: '₹24 LPA', link: 'https://www.iitm.ac.in' },
    { name: 'NIT Trichy - Computer Science', maxRank: 3200, cutoff: 'Rank 1400 - 3200', minPercentile: 98.0, location: 'Tiruchirappalli', avgPackage: '₹22 LPA', link: 'https://www.nitt.edu' }
  ],
  neet: [
    { name: 'AIIMS New Delhi - MBBS / MS', maxRank: 100, cutoff: 'Rank 1 - 100', minPercentile: 99.9, location: 'New Delhi', avgPackage: '₹32 LPA (Residency)', link: 'https://www.aiims.edu' },
    { name: 'JIPMER Puducherry - Clinical Medicine', maxRank: 450, cutoff: 'Rank 100 - 450', minPercentile: 99.5, location: 'Puducherry', avgPackage: '₹28 LPA', link: 'https://jipmer.edu.in' },
    { name: 'KMC Manipal - MBBS / MD', maxRank: 25000, cutoff: 'Rank 450 - 25000', minPercentile: 95.0, location: 'Manipal, KA', avgPackage: '₹25 LPA', link: 'https://www.manipal.edu' }
  ],
  cat: [
    { name: 'IIM Ahmedabad - PGP / MBA', maxRank: 500, cutoff: '99.5+ Percentile', minPercentile: 99.5, location: 'Ahmedabad, GJ', avgPackage: '₹34 LPA', link: 'https://www.iima.ac.in' },
    { name: 'IIM Bangalore - PGP Management', maxRank: 900, cutoff: '99.2+ Percentile', minPercentile: 99.2, location: 'Bengaluru, KA', avgPackage: '₹33 LPA', link: 'https://www.iimb.ac.in' },
    { name: 'FMS Delhi - MBA Finance', maxRank: 1500, cutoff: '98.8+ Percentile', minPercentile: 98.8, location: 'New Delhi', avgPackage: '₹32 LPA', link: 'https://www.fms.edu' }
  ],
  clat: [
    { name: 'NLSIU Bengaluru - BA LLB (Hons)', maxRank: 110, cutoff: 'Rank 1 - 110', minPercentile: 99.5, location: 'Bengaluru, KA', avgPackage: '₹22 LPA', link: 'https://www.nls.ac.in' },
    { name: 'NALSAR Hyderabad - Corporate Law', maxRank: 280, cutoff: 'Rank 110 - 280', minPercentile: 98.8, location: 'Hyderabad, TS', avgPackage: '₹20 LPA', link: 'https://www.nalsar.ac.in' }
  ]
};

const evaluateChance = (col, scoreInput) => {
  const num = parseFloat(String(scoreInput || '').replace(/[^\d.]/g, ''));
  if (Number.isNaN(num) || num <= 0) return 'Enter Rank / %ile';
  // Values <= 100 are treated as Percentile; > 100 treated as All India Rank
  if (num <= 100) {
    if (num >= col.minPercentile + 0.3) return 'Safety / High (94%)';
    if (num >= col.minPercentile - 0.5) return 'Target Match (75%)';
    if (num >= col.minPercentile - 3) return 'Moderate Reach (48%)';
    return 'Ambitious Reach (<25%)';
  }
  if (num <= col.maxRank * 0.85) return 'High Probability (92%)';
  if (num <= col.maxRank * 1.15) return 'Target Match (75%)';
  return 'Reach / Ambitious (35%)';
};

const CollegeCutoffPredictor = ({ darkMode, onClose }) => {
  const [examKey, setExamKey] = useState('jee');
  const [userScore, setUserScore] = useState('98.5');

  const rawList = SAMPLE_PREDICTIONS[examKey] || SAMPLE_PREDICTIONS.jee;
  const list = rawList.map(col => ({ ...col, chance: evaluateChance(col, userScore) }));

  return (
    <div className={`p-6 sm:p-8 rounded-3xl border ${
      darkMode ? 'bg-gradient-to-b from-[#0A1E3F] to-[#071326] border-[#003B73]' : 'bg-white border-[#BACDDF] shadow-md'
    }`}>
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6 pb-4 border-b border-[#003B73]/40 dark:border-[#003B73]/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-[#003B73] to-[#0265A6] text-white shadow-sm mb-2">
            <Target className="w-3.5 h-3.5" /> Entrance Rank & Cutoff Predictor
          </div>
          <h3 className={`text-xl font-black ${darkMode ? 'text-white' : 'text-[#051C3E]'}`}>
            University Admission Probability Engine
          </h3>
          <p className={`text-xs font-semibold ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Predict high-probability, target, and safety college matches based on previous year cutoffs
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              darkMode ? 'hover:bg-[#003B73] text-zinc-300' : 'hover:bg-[#BACDDF]/40 text-zinc-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Input Form Controls */}
      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <div>
          <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${
            darkMode ? 'text-zinc-300' : 'text-zinc-700'
          }`}>
            Target Entrance Exam
          </label>
          <select
            value={examKey}
            onChange={(e) => setExamKey(e.target.value)}
            className={`w-full p-3.5 rounded-2xl border text-sm font-bold cursor-pointer focus:outline-none ${
              darkMode ? 'bg-[#071326] border-[#003B73] text-white' : 'bg-[#EBF3FA] border-[#BACDDF] text-[#051C3E]'
            }`}
          >
            <option value="jee">JEE Advanced / Main (Engineering & AI)</option>
            <option value="neet">NEET PG / UG (Medical & Surgical)</option>
            <option value="cat">CAT 2026 (Management & B-Schools)</option>
            <option value="clat">CLAT (National Law Universities)</option>
          </select>
        </div>

        <div>
          <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${
            darkMode ? 'text-zinc-300' : 'text-zinc-700'
          }`}>
            Estimated Percentile / All India Rank
          </label>
          <input
            type="text"
            value={userScore}
            onChange={(e) => setUserScore(e.target.value)}
            placeholder="e.g. 98.5 Percentile or Rank 1200"
            className={`w-full p-3.5 rounded-2xl border text-sm font-bold focus:outline-none ${
              darkMode ? 'bg-[#071326] border-[#003B73] text-white placeholder-zinc-500' : 'bg-[#EBF3FA] border-[#BACDDF] text-[#051C3E] placeholder-zinc-400'
            }`}
          />
        </div>
      </div>

      {/* Predictions Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {list.map((col, idx) => (
          <div
            key={idx}
            className={`p-5 rounded-2xl border flex flex-col justify-between transition-all hover-lift ${
              darkMode ? 'bg-[#071326] border-[#003B73]' : 'bg-[#EBF3FA]/50 border-[#BACDDF]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-gradient-to-r from-[#003B73] to-[#0265A6] text-white shadow-sm">
                  {col.chance}
                </span>
                <span className={`text-[11px] font-semibold ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  {col.cutoff}
                </span>
              </div>

              <h4 className={`text-sm font-black ${darkMode ? 'text-white' : 'text-[#051C3E]'}`}>
                {col.name}
              </h4>

              <div className="flex items-center gap-3 text-xs mt-2 text-zinc-400">
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0265A6]" />
                  <span>{col.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#0265A6]" />
                  <span className="font-bold text-[#0265A6]">{col.avgPackage}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t flex items-center justify-between text-xs border-[#003B73]/40 dark:border-[#003B73]/60">
              <span className="text-[11px] font-semibold text-zinc-400">NIRF Verified Listing</span>
              <a
                href={col.link}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#0265A6] hover:underline flex items-center gap-1"
              >
                <span>Portal</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CollegeCutoffPredictor;
