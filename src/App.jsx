import React, { useState, useEffect, useContext, createContext, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMatches, connectLiveMatch } from './api';

/* ==========================================================================
   DATA (Cricket Matches, Hero Slides, Quotes, News, Navigation, Scoring Rules)
   ========================================================================== */
const HERO_SLIDES = [
  {
    id: 'slide-1',
    badge: 'LIVE BLOCKBUSTER • 2ND T20I',
    title: 'IND vs AUS: Thrilling Run Chase at the MCG',
    subtitle: 'India need 42 runs from 24 balls with Kohli & Hardik at the crease. Win probability shifts every ball.',
    image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1600&q=80',
    ctaPrimary: 'Watch Live Match',
    ctaRoute: '/matches/m1',
    ctaSecondary: 'Predict Winner (+50 pts)',
    ctaSecondaryRoute: '/predictions',
  },
  {
    id: 'slide-2',
    badge: 'PREDICT & WIN REWARDS',
    title: 'Call the Winner, Top Batter & Powerplay Score',
    subtitle: 'Earn up to +155 points per match. Climb the Krikbuzz Live Leaderboard and unlock your Gold Analyst badge.',
    image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80',
    ctaPrimary: 'Open Predictions',
    ctaRoute: '/predictions',
    ctaSecondary: 'View Leaderboard',
    ctaSecondaryRoute: '/leaderboard',
  },
  {
    id: 'slide-3',
    badge: 'AI MATCH ANALYST',
    title: 'Ask the Match: Real-Time Tactical Insights',
    subtitle: 'Get instant pitch reports, head-to-head stats, and winning strategies powered by our interactive match assistant.',
    image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=1600&q=80',
    ctaPrimary: 'Ask the Match AI',
    ctaRoute: '/ask-ai',
    ctaSecondary: 'Join Fan Chat',
    ctaSecondaryRoute: '/chat',
  },
];

const CRICKET_QUOTES = [
  {
    quote: "Enjoy the game and chase your dreams. Dreams do come true.",
    author: "Sachin Tendulkar",
    role: "Master Blaster",
  },
  {
    quote: "You don't play for the crowd, you play for the country.",
    author: "MS Dhoni",
    role: "Captain Cool",
  },
  {
    quote: "Whatever you want to do, do with full passion and work really hard towards it.",
    author: "Virat Kohli",
    role: "Chase Master",
  },
  {
    quote: "Cricket is a game of inches, nerves, and moments that turn legends into myths.",
    author: "Krikbuzz Live",
    role: "Daily Insight",
  },
];

const INITIAL_MATCHES = [
  {
    id: 'm1',
    series: 'Border-Gavaskar T20 Series • 2nd T20I',
    status: 'LIVE',
    venue: 'Melbourne Cricket Ground (MCG), Australia',
    toss: 'India won the toss and elected to bowl first',
    image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
    teamA: { code: 'AUS', name: 'Australia', score: '184/6', overs: '20.0', color: 'text-amber-300' },
    teamB: { code: 'IND', name: 'India', score: '143/3', overs: '16.0', color: 'text-cyan-300' },
    runs: 143,
    wickets: 3,
    ballsBowled: 96,
    target: 185,
    runsNeeded: 42,
    ballsLeft: 24,
    winProbA: 36,
    winProbB: 64,
    recentBalls: ['1', '4', 'W', '0', '6', '2', '1', '4', '1', '0', '6', '1'],
    manhattan: [6, 9, 12, 8, 11, 6, 7, 9, 5, 10, 8, 13, 9, 11, 7, 12],
    crr: '8.94',
    rrr: '10.50',
    batting: [
      { name: 'V. Kohli *', runs: 58, balls: 34, fours: 5, sixes: 2, sr: '170.5' },
      { name: 'H. Pandya', runs: 29, balls: 16, fours: 2, sixes: 2, sr: '181.2' },
    ],
    bowling: [
      { name: 'M. Starc', overs: '3.0', maidens: 0, runs: 31, wickets: 1, econ: '10.33' },
      { name: 'A. Zampa', overs: '4.0', maidens: 0, runs: 28, wickets: 2, econ: '7.00' },
    ],
    commentary: [
      { over: '16.0', text: 'SIX! Pandya launches Starc over long-on with effortless power!', type: 'six' },
      { over: '15.5', text: '1 run, clipped neatly to deep square leg by Kohli.', type: 'normal' },
      { over: '15.4', text: 'FOUR! Classic cover drive through the gap from Virat Kohli.', type: 'four' },
      { over: '15.3', text: 'Dot ball, sharp bouncer well ducked.', type: 'normal' },
      { over: '15.2', text: 'WICKET! Zampa strikes! Suryakumar caught at deep mid-wicket.', type: 'wicket' },
    ],
  },
  {
    id: 'm2',
    series: 'Champions Trophy Warm-up • ODI',
    status: 'LIVE',
    venue: "Lord's Cricket Ground, London",
    toss: 'England won the toss and elected to bat first',
    image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80',
    teamA: { code: 'ENG', name: 'England', score: '268/7', overs: '42.3', color: 'text-rose-300' },
    teamB: { code: 'SA', name: 'South Africa', score: 'Yet to bat', overs: '0.0', color: 'text-emerald-300' },
    runs: 268,
    wickets: 7,
    ballsBowled: 255,
    target: null,
    runsNeeded: null,
    ballsLeft: null,
    winProbA: 55,
    winProbB: 45,
    recentBalls: ['0', '1', '2', '4', '0', '1', '1', 'W', '0', '4', '1', '2'],
    manhattan: [4, 7, 6, 8, 5, 9, 6, 7, 10, 6, 5, 8],
    crr: '6.31',
    rrr: '-',
    batting: [
      { name: 'J. Buttler *', runs: 74, balls: 61, fours: 6, sixes: 3, sr: '121.3' },
      { name: 'L. Livingstone', runs: 22, balls: 19, fours: 1, sixes: 1, sr: '115.7' },
    ],
    bowling: [
      { name: 'K. Rabada', overs: '8.3', maidens: 1, runs: 49, wickets: 3, econ: '5.76' },
      { name: 'K. Maharaj', overs: '9.0', maidens: 0, runs: 44, wickets: 2, econ: '4.88' },
    ],
    commentary: [
      { over: '42.3', text: '2 runs, driven firmly into the deep cover pocket.', type: 'normal' },
      { over: '42.2', text: 'FOUR! Buttler scoops Rabada over fine leg!', type: 'four' },
      { over: '42.1', text: 'Dot ball, yorker length dug out cleanly.', type: 'normal' },
    ],
  },
  {
    id: 'm3',
    series: 'Premier T20 League • Match 18',
    status: 'UPCOMING',
    venue: 'Wankhede Stadium, Mumbai',
    toss: 'Starts Tomorrow • 7:30 PM IST',
    image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=1200&q=80',
    teamA: { code: 'MI', name: 'Mumbai Indians', score: '19:30 IST', overs: 'Tomorrow', color: 'text-sky-300' },
    teamB: { code: 'CSK', name: 'Chennai Super Kings', score: 'Upcoming', overs: 'Wankhede', color: 'text-amber-300' },
    target: null,
    winProbA: 50,
    winProbB: 50,
    recentBalls: [],
    manhattan: [],
    crr: '-',
    rrr: '-',
    batting: [],
    bowling: [],
    commentary: [],
  },
  {
    id: 'm4',
    series: 'Women’s World Cup • Group B',
    status: 'UPCOMING',
    venue: 'Eden Gardens, Kolkata',
    toss: 'Starts Friday • 3:00 PM IST',
    image: 'https://images.unsplash.com/photo-1593766827228-8737b4534aa6?auto=format&fit=crop&w=1200&q=80',
    teamA: { code: 'IND-W', name: 'India Women', score: '15:00 IST', overs: 'Friday', color: 'text-cyan-300' },
    teamB: { code: 'ENG-W', name: 'England Women', score: 'Upcoming', overs: 'Eden', color: 'text-rose-300' },
    target: null,
    winProbA: 52,
    winProbB: 48,
    recentBalls: [],
    manhattan: [],
    crr: '-',
    rrr: '-',
    batting: [],
    bowling: [],
    commentary: [],
  },
];

const NEWS_ITEMS = [
  {
    id: 'n1',
    category: 'MATCH REPORT',
    title: 'Kohli & Pandya steady the chase under MCG lights',
    time: '12 mins ago',
    image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80',
    summary: 'An unbroken 54-run partnership has swung win probability sharply toward India heading into the death overs.',
  },
  {
    id: 'n2',
    category: 'TACTICAL ANALYSIS',
    title: 'Why spin is outperforming pace in middle overs this series',
    time: '1 hour ago',
    image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80',
    summary: 'Wrist spinners have maintained an economy under 7.0 while taking wickets every 14 deliveries.',
  },
  {
    id: 'n3',
    category: 'HIGHLIGHTS',
    title: 'Top 5 catches from the Champions Trophy warm-up fixtures',
    time: '3 hours ago',
    image: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=900&q=80',
    summary: 'Diving boundary relays and one-handed stunners headline an electric week of international cricket.',
  },
];

const POINT_RULES = [
  { label: 'Match Winner', pts: '+50 pts', desc: 'Pick the winning team correctly before the toss/finish.' },
  { label: 'Top Batter', pts: '+30 pts', desc: 'Predict the highest run-scorer of the match.' },
  { label: 'Best Bowler', pts: '+30 pts', desc: 'Pick the bowler with the most wickets.' },
  { label: 'Powerplay Score', pts: '+25 pts', desc: 'Guess within ±5 runs of the 6-over total.' },
  { label: 'Win Streak Bonus', pts: '+20 pts', desc: 'Extra bonus for 3 correct predictions in a row.' },
  { label: 'Daily Check-In', pts: '+10 pts', desc: 'Visit and lock in at least one daily match pick.' },
];

const PRIMARY_NAV = [
  { label: 'Home', path: '/' },
  { label: 'Live Matches', path: '/live' },
  { label: 'Predictions', path: '/predictions' },
  { label: 'Leaderboard', path: '/leaderboard' },
  { label: 'News', path: '/news' },
];

const MORE_NAV = [
  { label: 'Fan Chat', path: '/chat' },
  { label: 'Ask the Match (AI)', path: '/ask-ai' },
  { label: 'Settings', path: '/settings' },
];

/* ==========================================================================
   APP CONTEXT (Auth, Predictions, Toast, Reminders, Live Ticker Toggle)
   ========================================================================== */
const AppContext = createContext(null);
const useApp = () => useContext(AppContext);

/* ==========================================================================
   REUSABLE UI COMPONENTS
   ========================================================================== */
const KrikbuzzLogo = ({ onClick }) => (
  <button onClick={onClick} className="flex items-center gap-2.5 shrink-0 group focus:outline-none">
    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 via-lime-400 to-cyan-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
      <svg className="w-5 h-5 text-[#060b18]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    </div>
    <div className="text-left leading-none">
      <div className="text-base sm:text-lg font-black tracking-tight text-white">
        KRIK<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-lime-300">BUZZ</span>
      </div>
      <div className="text-[9px] font-bold tracking-[0.2em] text-cyan-300">LIVE</div>
    </div>
  </button>
);

const Toast = ({ toast }) => {
  if (!toast) return null;
  const styles =
    toast.type === 'error'
      ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl border backdrop-blur-xl text-xs font-bold shadow-2xl ${styles}`}
    >
      {toast.message}
    </motion.div>
  );
};

const OverTracker = ({ balls = [] }) => {
  if (!balls.length) return null;
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {balls.slice(-8).map((b, i) => {
        const cls =
          b === 'W'
            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
            : b === '6'
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
              : b === '4'
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-white/5 border-white/10 text-slate-300';
        return (
          <span
            key={i}
            className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-black shrink-0 ${cls}`}
          >
            {b}
          </span>
        );
      })}
    </div>
  );
};

const WinProbabilityBar = ({ teamA, teamB, probA, probB }) => (
  <div className="space-y-1.5">
    <div className="flex justify-between text-[11px] font-bold">
      <span className="text-slate-300">
        {teamA.code} <span className="text-amber-300">{probA}%</span>
      </span>
      <span className="text-slate-400 uppercase tracking-wider text-[9px]">Win Probability</span>
      <span className="text-slate-300">
        <span className="text-emerald-300">{probB}%</span> {teamB.code}
      </span>
    </div>
    <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
      <div className="bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-700" style={{ width: `${probA}%` }} />
      <div className="bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-700" style={{ width: `${probB}%` }} />
    </div>
  </div>
);

const MatchCard = ({ match, navigate, isReminder, onToggleReminder }) => (
  <motion.div
    whileHover={{ y: -4 }}
    className="group bg-[#0c1428]/90 border border-white/10 hover:border-emerald-500/40 rounded-2xl overflow-hidden flex flex-col transition-all shadow-xl"
  >
    <div className="relative h-28 overflow-hidden">
      <img src={match.image} alt={match.series} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c1428] via-[#0c1428]/60 to-transparent" />
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md border ${
            match.status === 'LIVE'
              ? 'bg-orange-500/20 border-orange-400/50 text-orange-300'
              : 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
          }`}
        >
          {match.status === 'LIVE' ? '● LIVE' : 'UPCOMING'}
        </span>
        <span className="text-[10px] font-semibold text-slate-200 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full truncate">
          {match.series}
        </span>
      </div>
    </div>

    <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className={`font-black text-base ${match.teamA.color}`}>{match.teamA.code}</span>
          <span className="text-sm font-bold text-white tabular-nums">
            {match.teamA.score} <span className="text-xs text-slate-400 font-medium">({match.teamA.overs})</span>
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className={`font-black text-base ${match.teamB.color}`}>{match.teamB.code}</span>
          <span className="text-sm font-bold text-white tabular-nums">
            {match.teamB.score} <span className="text-xs text-slate-400 font-medium">({match.teamB.overs})</span>
          </span>
        </div>
      </div>

      {match.status === 'LIVE' && (
        <div className="space-y-3 pt-2 border-t border-white/10">
          <WinProbabilityBar teamA={match.teamA} teamB={match.teamB} probA={match.winProbA} probB={match.winProbB} />
          <OverTracker balls={match.recentBalls} />
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={() => navigate(`/matches/${match.id}`)}
          className="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-400/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <span>{match.status === 'LIVE' ? 'View Match Center' : 'Match Details'}</span>
          <span className="text-sm leading-none">→</span>
        </button>
        {match.status === 'UPCOMING' && onToggleReminder && (
          <button
            onClick={() => onToggleReminder(match.id)}
            className={`px-3.5 py-2.5 rounded-full text-xs font-bold border transition-all ${
              isReminder
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            {isReminder ? '✓ Reminded' : 'Remind'}
          </button>
        )}
      </div>
    </div>
  </motion.div>
);

const HowToGetPointsCard = () => (
  <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-5">
    <div>
      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Scoring Guide</span>
      <h2 className="text-xl font-black text-white mt-0.5">How to Earn Points</h2>
      <p className="text-xs text-slate-400 mt-1">Earn points on every live match and climb the Krikbuzz Live Leaderboard.</p>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {POINT_RULES.map((rule) => (
        <div key={rule.label} className="p-3.5 rounded-xl bg-[#060b18] border border-white/10 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">{rule.label}</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black">
              {rule.pts}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">{rule.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

const toEmbedUrl = (url = '') => {
  if (!url) return '';
  if (url.includes('/embed/')) return url;
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
  return url;
};

const LiveVideoPlayer = ({ defaultUrl = '' }) => {
  const [urlInput, setUrlInput] = useState(defaultUrl);
  const [activeUrl, setActiveUrl] = useState(toEmbedUrl(defaultUrl));

  const loadStream = (e) => {
    e.preventDefault();
    setActiveUrl(toEmbedUrl(urlInput.trim()));
  };

  return (
    <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <h2 className="text-sm font-black text-white uppercase tracking-wider">
            Live Stream
          </h2>
        </div>
        <form onSubmit={loadStream} className="flex gap-2 flex-1 max-w-md">
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste YouTube Live URL..."
            className="flex-1 px-3 py-1.5 rounded-xl bg-[#060b18] border border-white/10 text-white text-xs"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-xs font-black"
          >
            Load
          </button>
        </form>
      </div>

      {activeUrl ? (
        <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black">
          <iframe
            src={activeUrl}
            title="Live Match Stream"
            className="w-full h-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="aspect-video w-full rounded-xl border border-dashed border-white/15 bg-[#060b18] flex items-center justify-center text-xs text-slate-400 text-center px-4">
          Paste a YouTube Live link above and click Load to watch alongside live ball-by-ball scores.
        </div>
      )}
    </div>
  );
};

const Navbar = ({ route, navigate, onOpenSearch, user, logout }) => {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#060b18]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <KrikbuzzLogo onClick={() => navigate('/')} />

        <nav className="hidden md:flex items-center gap-1">
          {PRIMARY_NAV.map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="relative">
            <button
              onClick={() => setMoreOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 text-slate-300 hover:text-white hover:bg-white/5 border border-transparent flex items-center gap-1"
            >
              More <span className="text-[10px]">▾</span>
            </button>
            {moreOpen && (
              <div
                onMouseLeave={() => setMoreOpen(false)}
                className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#0c1428] border border-white/15 shadow-2xl p-2 space-y-1 z-50"
              >
                {MORE_NAV.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => {
                      navigate(item.path);
                      setMoreOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      route === item.path ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenSearch}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors"
            aria-label="Search matches"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/profile')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold whitespace-nowrap"
              >
                {user.name.split(' ')[0]} · {user.points} pts
              </button>
              <button
                onClick={logout}
                className="hidden sm:inline-block px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-200 text-xs font-bold"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-xs font-black whitespace-nowrap hover:opacity-90"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

const MobileBottomBar = ({ route, navigate }) => (
  <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#060b18]/95 backdrop-blur-md border-t border-white/10 px-2 py-2 grid grid-cols-5 gap-1">
    {PRIMARY_NAV.map((item) => {
      const active = route === item.path;
      return (
        <button
          key={item.path}
          onClick={() => navigate(item.path)}
          className={`py-2 rounded-xl text-[10px] font-bold transition-all ${
            active ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
          }`}
        >
          {item.label.split(' ')[0]}
        </button>
      );
    })}
  </nav>
);

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    href: 'https://instagram.com',
    color: 'hover:border-pink-400/50 hover:text-pink-300 hover:bg-pink-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    name: 'X (Twitter)',
    href: 'https://x.com',
    color: 'hover:border-cyan-400/50 hover:text-cyan-300 hover:bg-cyan-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com',
    color: 'hover:border-rose-400/50 hover:text-rose-300 hover:bg-rose-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
        <path d="m10 15 5-3-5-3z" />
      </svg>
    ),
  },
  {
    name: 'Telegram',
    href: 'https://t.me',
    color: 'hover:border-emerald-400/50 hover:text-emerald-300 hover:bg-emerald-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </svg>
    ),
  },
];

const Footer = ({ navigate }) => (
  <footer className="border-t border-white/10 bg-[#040812] mt-16 pb-20 md:pb-8">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      <div className="space-y-2">
        <KrikbuzzLogo onClick={() => navigate('/')} />
        <p className="text-xs text-slate-400 max-w-sm">
          Real-time cricket scores, ball-by-ball commentary, AI match analysis, and fan predictions in one sleek dashboard.
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 md:text-right">
          Follow Krikbuzz Live
        </p>
        <div className="flex flex-wrap gap-2.5">
          {SOCIAL_LINKS.map((social) => (
            <a
              key={social.name}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Follow us on ${social.name}`}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold transition-all ${social.color}`}
            >
              {social.icon}
              <span>{social.name}</span>
            </a>
          ))}
        </div>
      </div>
    </div>

    <div className="border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>© {new Date().getFullYear()} KRIKBUZZ LIVE. All rights reserved.</span>
        <span>Built for cricket fans everywhere.</span>
      </div>
    </div>
  </footer>
);

/* ==========================================================================
   PAGES
   ========================================================================== */
const HomePage = ({ matches, navigate, reminders, toggleReminder }) => {
  const [[slideIndex, direction], setSlide] = useState([0, 1]);
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setSlide(([current]) => [(current + 1) % HERO_SLIDES.length, 1]);
    }, 6500);
    const quoteTimer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % CRICKET_QUOTES.length);
    }, 5000);
    return () => {
      clearInterval(slideTimer);
      clearInterval(quoteTimer);
    };
  }, []);

  const paginate = (dir) => {
    setSlide(([current]) => [(current + dir + HERO_SLIDES.length) % HERO_SLIDES.length, dir]);
  };

  const slide = HERO_SLIDES[slideIndex];
  const currentQuote = CRICKET_QUOTES[quoteIdx];
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m) => m.status === 'UPCOMING');

  return (
    <div className="space-y-10">
      {/* Interactive Hero Carousel with Circular Quote Spotlight on the Left */}
      <div className="relative h-[360px] sm:h-[420px] rounded-3xl overflow-hidden border border-white/10 bg-[#0c1428] shadow-2xl">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={slide.id}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 80 : -80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -80 : 80 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050911]/95 via-[#060b18]/65 to-[#060b18]/20" />
          </motion.div>
        </AnimatePresence>

        {/* Overlay Content inside the Hero Banner */}
        <div className="absolute inset-0 z-10 flex items-center justify-between px-10 sm:px-14 gap-6">
          {/* LEFT: Circular Glass Quote Spotlight */}
          <div className="relative shrink-0 w-[235px] h-[235px] sm:w-[275px] sm:h-[275px] rounded-full border border-emerald-400/40 bg-[#050911]/70 backdrop-blur-xl shadow-[0_0_50px_rgba(16,185,129,0.22)] flex flex-col items-center justify-center text-center px-6 py-5 overflow-hidden">
            <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-emerald-400/25" />
            <div className="pointer-events-none absolute -top-10 -left-10 w-28 h-28 rounded-full bg-emerald-400/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -right-10 w-28 h-28 rounded-full bg-cyan-400/20 blur-2xl" />

            <span className="relative text-4xl leading-none font-serif text-emerald-400/80 mb-1 select-none">“</span>

            <div className="relative min-h-[104px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={quoteIdx}
                  initial={{ opacity: 0, scale: 0.9, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -12 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  className="space-y-2.5"
                >
                  <p className="text-xs sm:text-[13px] font-medium text-white italic leading-relaxed">
                    {currentQuote.quote}
                  </p>
                  <div className="space-y-0.5">
                    <div className="mx-auto h-[1px] w-8 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
                    <p className="text-[11px] font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-lime-300">
                      {currentQuote.author}
                    </p>
                    <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                      {currentQuote.role}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative flex items-center gap-1.5 mt-3">
              {CRICKET_QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setQuoteIdx(idx)}
                  aria-label={`Show quote ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === quoteIdx
                      ? 'w-5 bg-gradient-to-r from-emerald-400 to-lime-300'
                      : 'w-1.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Slide Headline & Quick Actions */}
          <div className="hidden md:flex flex-col items-start max-w-md space-y-3 bg-[#060b18]/50 backdrop-blur-md border border-white/10 rounded-2xl p-6">
            <span className="w-fit px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black tracking-widest">
              {slide.badge}
            </span>
            <h1 className="text-2xl lg:text-3xl font-black text-white leading-tight">{slide.title}</h1>
            <p className="text-xs text-slate-300 leading-relaxed">{slide.subtitle}</p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => navigate(slide.ctaRoute)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-xs font-black hover:opacity-90"
              >
                {slide.ctaPrimary}
              </button>
              <button
                onClick={() => navigate(slide.ctaSecondaryRoute)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold backdrop-blur-md"
              >
                {slide.ctaSecondary}
              </button>
            </div>
          </div>
        </div>

        {/* Prev / Next Controls */}
        <button
          onClick={() => paginate(-1)}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center"
        >
          ‹
        </button>
        <button
          onClick={() => paginate(1)}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center"
        >
          ›
        </button>

        {/* Slide Navigation Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setSlide([idx, idx > slideIndex ? 1 : -1])}
              className={`h-2 rounded-full transition-all ${idx === slideIndex ? 'w-7 bg-emerald-400' : 'w-2 bg-white/40'}`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Featured Live Matches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-white">Featured Live Matches</h2>
          <button onClick={() => navigate('/live')} className="text-xs font-bold text-emerald-300 hover:underline">
            View All →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {liveMatches.map((m) => (
            <MatchCard key={m.id} match={m} navigate={navigate} />
          ))}
        </div>
      </section>

      {/* Upcoming Matches */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-black text-white">Upcoming Fixtures</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {upcomingMatches.map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              navigate={navigate}
              isReminder={reminders.includes(m.id)}
              onToggleReminder={toggleReminder}
            />
          ))}
        </div>
      </section>

      {/* News & Highlights */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-white">Cricket News & Highlights</h2>
          <button onClick={() => navigate('/news')} className="text-xs font-bold text-emerald-300 hover:underline">
            All News →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {NEWS_ITEMS.map((item) => (
            <div key={item.id} className="bg-[#0c1428] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
              <img src={item.image} alt={item.title} className="w-full h-40 object-cover" />
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black text-cyan-300 tracking-wider">{item.category}</span>
                  <h3 className="text-sm font-black text-white leading-snug">{item.title}</h3>
                  <p className="text-xs text-slate-400">{item.summary}</p>
                </div>
                <span className="text-[10px] text-slate-500 pt-2">{item.time}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const LiveMatchesPage = ({ matches, navigate, reminders, toggleReminder }) => (
  <div className="space-y-6">
    <div>
      <h1 className="text-3xl font-black text-white">Live & Upcoming Matches</h1>
      <p className="text-sm text-slate-400 mt-1">Follow real-time scores, win probabilities, and over trackers.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {matches.map((m) => (
        <MatchCard
          key={m.id}
          match={m}
          navigate={navigate}
          isReminder={reminders.includes(m.id)}
          onToggleReminder={toggleReminder}
        />
      ))}
    </div>
  </div>
);

const MatchDetailsPage = ({ match, navigate }) => {
  const [tab, setTab] = useState('scoreboard');
  if (!match) {
    return (
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-8 text-center">
        <p className="text-slate-300">Match not found.</p>
        <button onClick={() => navigate('/live')} className="mt-4 px-4 py-2 rounded-xl bg-emerald-500 text-[#060b18] text-xs font-black">
          Back to Live Matches
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#0c1428]">
        <img src={match.image} alt={match.series} className="w-full h-48 sm:h-56 object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060b18] via-[#060b18]/70 to-transparent" />
        <div className="absolute inset-0 p-6 flex flex-col justify-end space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/50 text-orange-300 text-[10px] font-black">
              {match.status}
            </span>
            <span className="text-xs text-slate-300 font-semibold">{match.venue}</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                {match.teamA.code} {match.teamA.score} <span className="text-slate-400 text-lg">vs</span> {match.teamB.code} {match.teamB.score}
              </h1>
              <p className="text-xs text-slate-300 mt-1">{match.toss}</p>
            </div>
            <button
              onClick={() => navigate('/predictions')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-xs font-black w-fit"
            >
              Predict This Match (+50 pts)
            </button>
          </div>
        </div>
      </div>

      {match.status === 'LIVE' && (
        <>
          <LiveVideoPlayer defaultUrl="" />
          <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-4">
            <WinProbabilityBar teamA={match.teamA} teamB={match.teamB} probA={match.winProbA} probB={match.winProbB} />
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-bold text-slate-400">Recent Balls</span>
              <OverTracker balls={match.recentBalls} />
            </div>
          </div>
        </>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-2">
        {['scoreboard', 'commentary', 'manhattan'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
              tab === t ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'scoreboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-3 overflow-x-auto">
            <h3 className="text-sm font-black text-white">Batting</h3>
            {match.batting.length === 0 ? (
              <p className="text-xs text-slate-400">Match has not started yet.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2">Batter</th>
                    <th>R</th>
                    <th>B</th>
                    <th>4s</th>
                    <th>6s</th>
                    <th>SR</th>
                  </tr>
                </thead>
                <tbody>
                  {match.batting.map((b) => (
                    <tr key={b.name} className="border-b border-white/5 text-slate-200">
                      <td className="py-2.5 font-bold text-white">{b.name}</td>
                      <td className="font-black text-emerald-300">{b.runs}</td>
                      <td>{b.balls}</td>
                      <td>{b.fours}</td>
                      <td>{b.sixes}</td>
                      <td>{b.sr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-3 overflow-x-auto">
            <h3 className="text-sm font-black text-white">Bowling</h3>
            {match.bowling.length === 0 ? (
              <p className="text-xs text-slate-400">Match has not started yet.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2">Bowler</th>
                    <th>O</th>
                    <th>M</th>
                    <th>R</th>
                    <th>W</th>
                    <th>ECON</th>
                  </tr>
                </thead>
                <tbody>
                  {match.bowling.map((b) => (
                    <tr key={b.name} className="border-b border-white/5 text-slate-200">
                      <td className="py-2.5 font-bold text-white">{b.name}</td>
                      <td>{b.overs}</td>
                      <td>{b.maidens}</td>
                      <td>{b.runs}</td>
                      <td className="font-black text-cyan-300">{b.wickets}</td>
                      <td>{b.econ}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'commentary' && (
        <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-3">
          {match.commentary.length === 0 ? (
            <p className="text-xs text-slate-400">No commentary available yet.</p>
          ) : (
            match.commentary.map((c, idx) => (
              <div key={idx} className="flex gap-3 p-3 rounded-xl bg-[#060b18] border border-white/5">
                <span className="text-xs font-black text-emerald-300 shrink-0 w-10">{c.over}</span>
                <p className="text-xs text-slate-200">{c.text}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'manhattan' && (
        <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-black text-white">Runs per Over (Manhattan Chart)</h3>
          {match.manhattan.length === 0 ? (
            <p className="text-xs text-slate-400">Chart available once the match starts.</p>
          ) : (
            <div className="flex items-end gap-2 h-40 pt-4">
              {match.manhattan.map((runs, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[9px] font-bold text-slate-300">{runs}</span>
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-emerald-600 to-lime-400 transition-all"
                    style={{ height: `${Math.min(100, (runs / 16) * 100)}%` }}
                  />
                  <span className="text-[9px] text-slate-500">{i + 1}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const PredictionsPage = ({ matches = [], navigate }) => {
  const { user, predictions, addPrediction, showToast } = useApp();
  const [matchId, setMatchId] = useState(matches[0]?.id || '');
  const [winner, setWinner] = useState(matches[0]?.teamA?.code || '');
  const [topBatter, setTopBatter] = useState('V. Kohli');
  const [powerplayScore, setPowerplayScore] = useState('52');

  const match = matches.find((m) => m.id === matchId) || matches[0];
  const alreadyPredicted = match ? predictions.some((p) => p.matchId === match.id) : false;

  const handleMatchChange = (e) => {
    const nextId = e.target.value;
    setMatchId(nextId);
    const nextMatch = matches.find((m) => m.id === nextId);
    if (nextMatch) setWinner(nextMatch.teamA.code);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please login to submit predictions.', 'error');
      navigate('/login');
      return;
    }
    if (!match) {
      showToast('No match available for prediction.', 'error');
      return;
    }
    if (alreadyPredicted) {
      showToast('You already submitted a prediction for this match!', 'error');
      return;
    }
    addPrediction({
      id: `pred-${Date.now()}`,
      matchId: match.id,
      matchLabel: `${match.teamA.code} vs ${match.teamB.code}`,
      winner,
      topBatter,
      powerplayScore,
      pointsEarned: 50,
      createdAt: new Date().toLocaleTimeString(),
    });
    showToast('Prediction submitted successfully! (+50 pts)', 'success');
  };

  if (!match) {
    return (
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-8 text-center">
        <h2 className="text-xl font-bold text-white">No matches available</h2>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white">Match Predictions</h1>
        <p className="text-slate-400 text-sm mt-1">Pick the winner, top batter, and powerplay score to earn points.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Select Match</label>
            <select
              value={matchId}
              onChange={handleMatchChange}
              className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.teamA.code} vs {m.teamB.code} ({m.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Match Winner</label>
            <div className="grid grid-cols-2 gap-3">
              {[match.teamA, match.teamB].map((team) => (
                <button
                  key={team.code}
                  type="button"
                  onClick={() => setWinner(team.code)}
                  className={`py-3 rounded-xl font-bold text-sm border transition-all ${
                    winner === team.code
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-[#060b18] border-white/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {team.code}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Top Batter</label>
              <input
                type="text"
                value={topBatter}
                onChange={(e) => setTopBatter(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Powerplay Score</label>
              <input
                type="number"
                min="0"
                value={powerplayScore}
                onChange={(e) => setPowerplayScore(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={alreadyPredicted}
            className={`w-full py-3.5 rounded-xl text-sm font-black transition-all ${
              alreadyPredicted
                ? 'bg-white/10 text-emerald-300 border border-emerald-500/40 cursor-not-allowed'
                : 'bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] hover:opacity-90'
            }`}
          >
            {alreadyPredicted ? '✓ Prediction Locked In for This Match' : 'Submit Prediction (+50 pts)'}
          </button>
        </form>

        <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-black text-white">Your Predictions</h2>
          {predictions.length === 0 ? (
            <p className="text-sm text-slate-400">No predictions submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {predictions.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#060b18] border border-white/10 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-white">
                    <span>{p.matchLabel}</span>
                    <span className="text-emerald-300">+{p.pointsEarned} pts</span>
                  </div>
                  <p className="text-slate-400">
                    Winner: {p.winner} · Batter: {p.topBatter}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <HowToGetPointsCard />
    </div>
  );
};

const LeaderboardPage = () => {
  const { user } = useApp();
  const baseRanks = [
    { name: 'Arjun Mehta', pts: 640, streak: 5, badge: 'Gold Analyst' },
    { name: 'Sneha Reddy', pts: 590, streak: 4, badge: 'Pro Predictor' },
    { name: 'Rohan Sharma', pts: 515, streak: 3, badge: 'Rising Star' },
    { name: 'Priya Nair', pts: 480, streak: 2, badge: 'Fan Expert' },
  ];
  const rows = user
    ? [...baseRanks, { name: `${user.name} (You)`, pts: user.points, streak: 1, badge: 'Member' }].sort((a, b) => b.pts - a.pts)
    : baseRanks;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white">Global Leaderboard</h1>
        <p className="text-sm text-slate-400 mt-1">Top cricket predictors on Krikbuzz Live this season.</p>
      </div>
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-white/5 text-slate-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3">Rank</th>
              <th className="px-5 py-3">Predictor</th>
              <th className="px-5 py-3">Badge</th>
              <th className="px-5 py-3 text-right">Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} className="border-t border-white/5 text-slate-200">
                <td className="px-5 py-3.5 font-black text-emerald-300">#{i + 1}</td>
                <td className="px-5 py-3.5 font-bold text-white">{r.name}</td>
                <td className="px-5 py-3.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-bold">{r.badge}</span>
                </td>
                <td className="px-5 py-3.5 text-right font-black text-lime-300">{r.pts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <HowToGetPointsCard />
    </div>
  );
};

const NewsPage = () => (
  <div className="space-y-6">
    <h1 className="text-3xl font-black text-white">Cricket News & Highlights</h1>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {NEWS_ITEMS.map((item) => (
        <div key={item.id} className="bg-[#0c1428] border border-white/10 rounded-2xl overflow-hidden">
          <img src={item.image} alt={item.title} className="w-full h-44 object-cover" />
          <div className="p-5 space-y-2">
            <span className="text-[10px] font-black text-cyan-300 tracking-wider">{item.category}</span>
            <h3 className="text-base font-black text-white">{item.title}</h3>
            <p className="text-xs text-slate-400">{item.summary}</p>
            <p className="text-[10px] text-slate-500 pt-2">{item.time}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const FanChatPage = () => {
  const { user } = useApp();
  const [messages, setMessages] = useState([
    { id: 1, author: 'Arjun', text: 'What a six from Pandya over long-on!!', time: '2m ago' },
    { id: 2, author: 'Sneha', text: 'India look comfortable if Kohli stays till the 19th over.', time: '1m ago' },
  ]);
  const [input, setInput] = useState('');

  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), author: user ? user.name : 'Guest Fan', text: input.trim(), time: 'Just now' },
    ]);
    setInput('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-3xl font-black text-white">Fan Community Chat</h1>
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {messages.map((m) => (
            <div key={m.id} className="p-3 rounded-xl bg-[#060b18] border border-white/5">
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span className="font-bold text-emerald-300">{m.author}</span>
                <span>{m.time}</span>
              </div>
              <p className="text-xs text-white">{m.text}</p>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Share your match reaction..."
            className="flex-1 px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-xs"
          />
          <button type="submit" className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-xs font-black">
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

const AskMatchPage = () => {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState([
    {
      q: 'Who has the advantage in IND vs AUS right now?',
      a: 'India holds a 64% win probability with Kohli (58*) and Pandya (29*) settled at the crease needing 42 off 24 balls.',
    },
  ]);

  const ask = (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setHistory((prev) => [
      ...prev,
      {
        q: question.trim(),
        a: 'Based on current run rate (8.94) and wickets in hand (7), keeping two boundaries per over puts the chasing side strongly ahead.',
      },
    ]);
    setQuestion('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-3xl font-black text-white">Ask the Match (AI Analyst)</h1>
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {history.map((h, i) => (
            <div key={i} className="space-y-2">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 font-bold">
                You: {h.q}
              </div>
              <div className="p-3 rounded-xl bg-[#060b18] border border-white/10 text-xs text-slate-200">
                AI Analyst: {h.a}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={ask} className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about pitch report, required rate, or tactics..."
            className="flex-1 px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-xs"
          />
          <button type="submit" className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060b18] text-xs font-black">
            Ask AI
          </button>
        </form>
      </div>
    </div>
  );
};

const ProfilePage = ({ navigate }) => {
  const { user, predictions, logout } = useApp();
  if (!user) {
    return (
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-8 text-center space-y-4">
        <h2 className="text-xl font-black text-white">You are not logged in</h2>
        <button onClick={() => navigate('/login')} className="px-5 py-2.5 rounded-xl bg-emerald-500 text-[#060b18] text-xs font-black">
          Login / Register
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">{user.name}</h1>
          <p className="text-xs text-slate-400">{user.email}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-emerald-300">{user.points} pts</div>
          <button onClick={logout} className="text-xs font-bold text-rose-300 hover:underline mt-1">
            Logout
          </button>
        </div>
      </div>

      <div className="bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-3">
        <h2 className="text-lg font-black text-white">Point History Ledger</h2>
        {predictions.length === 0 ? (
          <p className="text-xs text-slate-400">Make your first match prediction to start earning points!</p>
        ) : (
          predictions.map((p) => (
            <div key={p.id} className="flex justify-between p-3 rounded-xl bg-[#060b18] border border-white/5 text-xs">
              <span className="text-slate-200 font-bold">{p.matchLabel} Prediction</span>
              <span className="text-emerald-300 font-black">+{p.pointsEarned} pts</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const LoginPage = ({ navigate }) => {
  const { login, showToast } = useApp();
  const [name, setName] = useState('Cricket Fan');
  const [email, setEmail] = useState('fan@krikbuzz.live');

  const handleLogin = (e) => {
    e.preventDefault();
    login({ name: name.trim() || 'Cricket Fan', email: email.trim(), points: 100 });
    showToast('Welcome to KRIKBUZZ LIVE!', 'success');
    navigate('/');
  };

  return (
    <form onSubmit={handleLogin} className="max-w-md mx-auto bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-4">
      <h1 className="text-2xl font-black text-white">Login to Krikbuzz Live</h1>
      <p className="text-xs text-slate-400">Demo login — no backend required.</p>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Display Name"
        className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
        required
      />
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
        required
      />
      <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-400 text-[#060b18] text-sm font-black">
        Continue (+100 Starter pts)
      </button>
    </form>
  );
};

const SettingsPage = ({ liveEnabled, setLiveEnabled }) => (
  <div className="max-w-2xl mx-auto bg-[#0c1428] border border-white/10 rounded-2xl p-6 space-y-5">
    <h1 className="text-2xl font-black text-white">Settings</h1>
    <div className="flex items-center justify-between p-4 rounded-xl bg-[#060b18] border border-white/10">
      <div>
        <div className="text-sm font-bold text-white">Live Score Auto-Updates</div>
        <div className="text-xs text-slate-400">Stream real-time ball-by-ball updates from the Krikbuzz Live backend.</div>
      </div>
      <button
        onClick={() => setLiveEnabled((v) => !v)}
        className={`px-4 py-2 rounded-xl text-xs font-black ${
          liveEnabled ? 'bg-emerald-500 text-[#060b18]' : 'bg-white/10 text-slate-300'
        }`}
      >
        {liveEnabled ? 'ON' : 'OFF'}
      </button>
    </div>
  </div>
);

/* ==========================================================================
   MAIN APP COMPONENT
   ========================================================================== */
export default function App() {
  const [route, setRoute] = useState('/');
  const [matches, setMatches] = useState(INITIAL_MATCHES);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [toast, setToast] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [miniOpen, setMiniOpen] = useState(true);
  const [liveMatch, setLiveMatch] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);

  // Connection & auto-resume tracking (persists across refreshes)
  const lastSeqRef = React.useRef(Number(localStorage.getItem('kb_last_seq') || 0));
  const wasOfflineRef = React.useRef(false);
  const toastTimerRef = React.useRef(null);
  const [connStatus, setConnStatus] = useState('connecting'); // 'connected' | 'connecting' | 'offline'
  const [showResumePrompt, setShowResumePrompt] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('kb_user')) || null;
    } catch {
      return null;
    }
  });
  const [predictions, setPredictions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('kb_predictions')) || [];
    } catch {
      return [];
    }
  });
  const [reminders, setReminders] = useState([]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  };

  const navigate = (path) => {
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const login = (nextUser) => {
    setUser(nextUser);
    localStorage.setItem('kb_user', JSON.stringify(nextUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('kb_user');
    showToast('Logged out successfully.', 'success');
    navigate('/login');
  };

  const addPrediction = (pred) => {
    const next = [pred, ...predictions];
    setPredictions(next);
    localStorage.setItem('kb_predictions', JSON.stringify(next));
    if (user) {
      const updatedUser = { ...user, points: user.points + pred.pointsEarned };
      login(updatedUser);
    }
  };

  const toggleReminder = (id) => {
    setReminders((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? 'Reminder removed.' : 'Match reminder set!', 'success');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  // Connect to Krikbuzz Live Backend & WebSocket with auto-reconnect + catch-up
  useEffect(() => {
    if (!liveEnabled) {
      setConnStatus('offline');
      return;
    }

    let offlineTimer = null;
    let resumeTimer = null;

    getMatches()
      .then((data) => {
        const demo = data.matches?.find((m) => m.id === 'demo') || data.matches?.[0];
        if (!demo) return;
        setLiveMatch(demo);
        setMatches((prev) =>
          prev.map((m) =>
            m.id === 'm1'
              ? {
                  ...m,
                  runs: demo.runs,
                  wickets: demo.wickets,
                  teamB: { ...m.teamB, score: `${demo.runs}/${demo.wickets}`, overs: demo.overs },
                  crr: demo.runRate,
                }
              : m
          )
        );
      })
      .catch((err) => console.error('Failed to load match:', err));

    const applyBall = (msg) => {
      const seq = Number(msg.seq || 0);
      if (seq > 0 && seq <= lastSeqRef.current) return; // skip duplicates
      if (seq > 0) {
        lastSeqRef.current = seq;
        localStorage.setItem('kb_last_seq', String(seq));
      }

      setLiveMatch((prev) => ({
        ...prev,
        id: msg.matchId,
        innings: msg.innings,
        ...(msg.score || {}),
      }));
      setRecentBalls((prev) => [msg, ...prev].slice(0, 12));

      const ballLabel = msg.isWicket ? 'W' : String((msg.runs || 0) + (msg.extras || 0));
      setMatches((prev) =>
        prev.map((m) => {
          if (m.id !== 'm1') return m;
          const nextRuns = msg.score?.runs ?? m.runs;
          const nextWickets = msg.score?.wickets ?? m.wickets;
          return {
            ...m,
            runs: nextRuns,
            wickets: nextWickets,
            teamB: {
              ...m.teamB,
              score: `${nextRuns}/${nextWickets}`,
              overs: msg.score?.overs ?? m.teamB.overs,
            },
            crr: msg.score?.runRate ?? m.crr,
            recentBalls: [...m.recentBalls.slice(-11), ballLabel],
            commentary: [
              {
                over: `${msg.over}.${msg.ballInOver}`,
                text: msg.commentary || `${msg.batter} vs ${msg.bowler}: ${ballLabel} run(s)`,
                type: msg.isWicket ? 'wicket' : msg.runs === 6 ? 'six' : msg.runs === 4 ? 'four' : 'normal',
              },
              ...m.commentary.slice(0, 19),
            ],
          };
        })
      );
    };

    const client = connectLiveMatch(
      'demo',
      () => lastSeqRef.current,
      (msg) => {
        if (msg.type === 'ball') applyBall(msg);
        else if (msg.type === 'commentary') {
          setRecentBalls((prev) =>
            prev.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.commentary } : b))
          );
          setMatches((prev) =>
            prev.map((m) => {
              if (m.id !== 'm1' || !m.commentary.length) return m;
              return {
                ...m,
                commentary: m.commentary.map((c, idx) =>
                  idx === 0 ? { ...c, text: msg.commentary } : c
                ),
              };
            })
          );
        }
      },
      (status) => {
        setConnStatus(status);

        if (status === 'connected') {
          clearTimeout(offlineTimer);
          if (wasOfflineRef.current) {
            wasOfflineRef.current = false;
            setShowResumePrompt(true);
            showToast('Back online! Syncing from where you stopped.', 'success');
            clearTimeout(resumeTimer);
            resumeTimer = setTimeout(() => setShowResumePrompt(false), 4000);
          } else {
            setShowResumePrompt(false);
          }
        } else if (status === 'offline') {
          clearTimeout(offlineTimer);
          offlineTimer = setTimeout(() => {
            if (!wasOfflineRef.current) {
              wasOfflineRef.current = true;
              setShowResumePrompt(true);
              showToast('Internet disconnected. Reconnecting automatically...', 'error');
            }
          }, 1500);
        }
      }
    );

    return () => {
      clearTimeout(offlineTimer);
      clearTimeout(resumeTimer);
      client.close();
    };
  }, [liveEnabled]);

  const contextValue = useMemo(
    () => ({ user, login, logout, predictions, addPrediction, showToast, liveMatch, recentBalls }),
    [user, predictions, liveMatch, recentBalls]
  );

  const activeMatch = route.startsWith('/matches/')
    ? matches.find((m) => m.id === route.split('/')[2])
    : matches[0];

  const filteredSearch = matches.filter(
    (m) =>
      m.teamA.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamB.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.series.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderPage = () => {
    if (route === '/') return <HomePage matches={matches} navigate={navigate} reminders={reminders} toggleReminder={toggleReminder} />;
    if (route === '/live') return <LiveMatchesPage matches={matches} navigate={navigate} reminders={reminders} toggleReminder={toggleReminder} />;
    if (route.startsWith('/matches/')) return <MatchDetailsPage match={activeMatch} navigate={navigate} />;
    if (route === '/predictions') return <PredictionsPage matches={matches} navigate={navigate} />;
    if (route === '/leaderboard') return <LeaderboardPage />;
    if (route === '/news') return <NewsPage />;
    if (route === '/chat') return <FanChatPage />;
    if (route === '/ask-ai') return <AskMatchPage />;
    if (route === '/profile') return <ProfilePage navigate={navigate} />;
    if (route === '/login') return <LoginPage navigate={navigate} />;
    if (route === '/settings') return <SettingsPage liveEnabled={liveEnabled} setLiveEnabled={setLiveEnabled} />;
    return <HomePage matches={matches} navigate={navigate} reminders={reminders} toggleReminder={toggleReminder} />;
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-[#060b18] text-slate-100 flex flex-col">
        <Navbar route={route} navigate={navigate} onOpenSearch={() => setSearchOpen(true)} user={user} logout={logout} />

        {/* Offline & Resume Banners */}
        {connStatus === 'offline' && (
          <div className="bg-rose-500/15 border-b border-rose-500/40 px-4 py-2 text-center text-xs font-bold text-rose-200">
            Connection lost — waiting for internet to resume from ball #{lastSeqRef.current}...
          </div>
        )}

        {connStatus === 'connected' && showResumePrompt && (
          <div className="bg-emerald-500/15 border-b border-emerald-500/40 px-4 py-2 flex items-center justify-center gap-3 text-xs text-emerald-200 font-bold">
            <span>Back online! You are synced from ball #{lastSeqRef.current}.</span>
            <button
              onClick={() => setShowResumePrompt(false)}
              className="px-3 py-1 rounded-lg bg-emerald-500 text-[#060b18] font-black hover:opacity-90"
            >
              Continue Live
            </button>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer navigate={navigate} />
        <MobileBottomBar route={route} navigate={navigate} />

        {/* Floating PiP Mini Score Widget */}
        {miniOpen && route !== '/matches/m1' && (
          <div className="hidden sm:flex fixed bottom-6 right-6 z-40 items-center gap-3 px-4 py-3 rounded-2xl bg-[#0c1428]/95 backdrop-blur-md border border-emerald-500/40 shadow-2xl">
            <button onClick={() => navigate('/matches/m1')} className="text-left">
              <div className="text-[9px] font-black text-orange-300 uppercase tracking-wider">● Live Score</div>
              <div className="text-xs font-black text-white">
                {matches[0].teamA.code} {matches[0].teamA.score} vs {matches[0].teamB.code} {matches[0].teamB.score}
              </div>
            </button>
            <button onClick={() => setMiniOpen(false)} className="text-slate-400 hover:text-white text-xs font-bold pl-2">
              ✕
            </button>
          </div>
        )}

        {/* Search Modal */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 px-4" onClick={() => setSearchOpen(false)}>
            <div className="w-full max-w-lg bg-[#0c1428] border border-white/15 rounded-2xl p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search teams or series..."
                className="w-full px-4 py-3 rounded-xl bg-[#060b18] border border-white/10 text-white text-sm"
              />
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {filteredSearch.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      navigate(`/matches/${m.id}`);
                      setSearchOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#060b18] hover:bg-white/5 border border-white/5 flex justify-between text-xs"
                  >
                    <span className="font-bold text-white">
                      {m.teamA.code} vs {m.teamB.code}
                    </span>
                    <span className="text-slate-400">{m.status}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <AnimatePresence>{toast && <Toast toast={toast} />}</AnimatePresence>
      </div>
    </AppContext.Provider>
  );
}