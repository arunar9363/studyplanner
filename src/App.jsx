// src/App.jsx
import React, { useState, useEffect } from 'react';
import { Heart, BookOpen, Brain, Award, Clock, Sparkles, Sun, Moon } from 'lucide-react';
import AIStudyMode from './components/AIStudyMode';
import { callGeminiAPI } from './services/geminiApi';
import './App.css';

const NEETStudyCompanion = () => {
  const [userName, setUserName] = useState('');
  const [isNameSet, setIsNameSet] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');
  const [studyStreak, setStudyStreak] = useState(0);
  const [totalHours, setTotalHours] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(25);
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [dailyQuote, setDailyQuote] = useState('');
  const [journalEntry, setJournalEntry] = useState('');
  const [journalResponse, setJournalResponse] = useState('');
  const [showEasterEgg, setShowEasterEgg] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [isApiKeySet, setIsApiKeySet] = useState(false);
  const [showStreakPopup, setShowStreakPopup] = useState(false);
  const [isLoadingJournal, setIsLoadingJournal] = useState(false);

  const motivationalQuotes = [
    "Every solved question is a step closer to your white coat dream, {name}! 🩺✨",
    "Your dedication today shapes your tomorrow, {name}. Keep shining! 💜",
    "Small progress is still progress, {name}. You're doing amazing! 🌱",
    "Remember why you started, {name}. That dream is worth every hour! 💪",
    "You're not just studying, {name}, you're building your future! 🌟",
    "Tough times don't last, but tough students do. You've got this, {name}! 🔥",
    "Your future patients are waiting for you, {name}. Keep going! 👩‍⚕️❤️"
  ];

  const streakMessages = [
    { week: 1, message: "🎉 Amazing! 7 days of dedication! You're building something beautiful, {name}!" },
    { week: 2, message: "🌟 Two weeks strong! Your consistency is inspiring, {name}! Keep this fire burning!" },
    { week: 3, message: "🚀 Three weeks! You're unstoppable, {name}! Your future is getting brighter!" },
    { week: 4, message: "👑 One month streak! You're a champion, {name}! Nothing can stop you now!" }
  ];

  // Load daily quote
  useEffect(() => {
    const today = new Date().toDateString();
    const lastQuoteDate = localStorage.getItem('lastQuoteDate');

    if (lastQuoteDate !== today) {
      const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
      const personalizedQuote = randomQuote.replace('{name}', userName || 'friend');
      setDailyQuote(personalizedQuote);
      localStorage.setItem('lastQuoteDate', today);
      localStorage.setItem('dailyQuote', personalizedQuote);
    } else {
      const savedQuote = localStorage.getItem('dailyQuote');
      setDailyQuote(savedQuote || motivationalQuotes[0].replace('{name}', userName || 'friend'));
    }
  }, [userName]);

  // Check for streak milestone
  useEffect(() => {
    if (studyStreak > 0 && studyStreak % 7 === 0) {
      setShowStreakPopup(true);
    }
  }, [studyStreak]);

  // Timer logic
  useEffect(() => {
    let interval;
    if (isTimerRunning && (timerMinutes > 0 || timerSeconds > 0)) {
      interval = setInterval(() => {
        if (timerSeconds === 0) {
          if (timerMinutes === 0) {
            // Timer finished
            setIsTimerRunning(false);
            const hoursStudied = customMinutes / 60;
            setTotalHours(prev => prev + hoursStudied);
            setStudyStreak(prev => prev + 1);
          } else {
            setTimerMinutes(prev => prev - 1);
            setTimerSeconds(59);
          }
        } else {
          setTimerSeconds(prev => prev - 1);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerMinutes, timerSeconds, customMinutes]);

  const handleNameSubmit = (e) => {
    e.preventDefault();
    if (userName.trim()) {
      setIsNameSet(true);
      setStudyStreak(Math.floor(Math.random() * 7) + 1);
      setTotalHours(Math.floor(Math.random() * 50) + 10);
    }
  };

  const handleJournalSubmit = async () => {
    if (!journalEntry.trim()) return;

    const prompt = `The user (${userName}) shared: "${journalEntry}". 
Respond with empathy, care, and motivation. Be supportive like a caring friend. 
Acknowledge their feelings, provide encouragement, and remind them of their NEET goals.
Keep it warm, personal, and under 100 words. Use their name ${userName}.`;

    setIsLoadingJournal(true);
    const response = await callGeminiAPI(prompt, geminiApiKey);
    setIsLoadingJournal(false);
    setJournalResponse(response);
  };

  const startTimer = () => {
    setTimerMinutes(customMinutes);
    setTimerSeconds(0);
    setIsTimerRunning(true);
  };

  const pauseTimer = () => {
    setIsTimerRunning(false);
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    setTimerMinutes(customMinutes);
    setTimerSeconds(0);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: "Good Morning", icon: <Sun size={24} /> };
    if (hour < 17) return { text: "Good Afternoon", icon: <Sun size={24} /> };
    return { text: "Good Evening", icon: <Moon size={24} /> };
  };

  const greeting = getGreeting();
  const bgColor = isDarkMode ? '#1a1a2e' : 'linear-gradient(135deg, #ffd1dc 0%, #e6e6fa 50%, #dda0dd 100%)';
  const cardBg = isDarkMode ? '#16213e' : 'rgba(255, 255, 255, 0.95)';
  const textColor = isDarkMode ? '#e9d5ff' : '#9333ea';
  const textSecondary = isDarkMode ? '#c084fc' : '#6b21a8';

  // Onboarding Screen
  if (!isNameSet) {
    return (
      <div style={{
        minHeight: '100vh',
        background: bgColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
      }}>
        <div style={{
          background: cardBg,
          borderRadius: '30px',
          padding: '50px 40px',
          boxShadow: '0 20px 60px rgba(221, 160, 221, 0.4)',
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>🌸</div>
          <h1 style={{ fontSize: '32px', color: textColor, marginBottom: '10px', fontWeight: '600' }}>
            Welcome, Future Doctor!
          </h1>
          <p style={{ color: textSecondary, fontSize: '16px', marginBottom: '30px' }}>
            Let's start your NEET journey✨
          </p>

          <form onSubmit={handleNameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input
              type="text"
              placeholder="What should I call you? Today (Sakshii/Nidhi)😇"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              style={{
                width: '100%',
                padding: '15px 20px',
                fontSize: '16px',
                fontWeight: '600',
                border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
                background: isDarkMode ? '#0f1419' : 'white',
                color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
                borderRadius: '15px',
                outline: 'none',
                fontFamily: 'inherit'
              }}
            />
            <button
              type="submit"
              style={{
                padding: '15px',
                background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                fontSize: '18px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                boxShadow: '0 5px 15px rgba(221, 160, 221, 0.3)'
              }}
              onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              Let's Begin! 🚀
            </button>
          </form>
        </div>

        {/* Easter Egg Button */}
        <div style={{ position: 'fixed', bottom: '20px', right: '20px' }}>
          <button
            onClick={() => setShowEasterEgg(!showEasterEgg)}
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 5px 15px rgba(221, 160, 221, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.target.style.transform = 'scale(1.1)'}
            onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
          >
            🌻
          </button>
        </div>

        {/* Easter Egg Modal */}
        {showEasterEgg && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000
          }} onClick={() => setShowEasterEgg(false)}>
            <div style={{
              background: 'white',
              borderRadius: '20px',
              padding: '40px',
              maxWidth: '500px',
              textAlign: 'center',
              boxShadow: '0 20px 60px rgba(221, 160, 221, 0.4)'
            }} onClick={(e) => e.stopPropagation()}>
              <div style={{ fontSize: '50px', marginBottom: '20px' }}>🌻</div>
              <h3 style={{ color: '#c084fc', fontSize: '24px', marginBottom: '15px' }}>About This App</h3>
              <p style={{ color: '#6b21a8', fontSize: '16px', lineHeight: '1.8' }}>
                Made with care by someone who believes in your dream.
                <br /><br />
                Every feature was chosen to support your journey to becoming a doctor.
                <br /><br />
                You're capable of amazing things. Keep believing! 💜
              </p>
              <button
                onClick={() => setShowEasterEgg(false)}
                style={{
                  marginTop: '25px',
                  padding: '12px 30px',
                  background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '15px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                Close ✨
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Main App
  return (
    <div style={{
      minHeight: '100vh',
      background: bgColor,
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    }}>
      {/* Header */}
      <div style={{
        background: cardBg,
        padding: '20px 30px',
        boxShadow: '0 4px 20px rgba(221, 160, 221, 0.2)',
        marginBottom: '30px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {greeting.icon}
            <h2 style={{ color: textColor, fontSize: '24px', margin: 0 }}>
              {greeting.text}, {userName}!
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              style={{
                padding: '8px 15px',
                background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                color: 'white',
                border: 'none',
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
              onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
            >
              {isDarkMode ? '☀️ Light' : '🌙 Dark'}
            </button>
            <div style={{
              background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
              padding: '8px 15px',
              borderRadius: '20px',
              color: 'white',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              🔥 {studyStreak} day streak
            </div>
            <div style={{
              background: 'linear-gradient(135deg, #e6e6fa, #c084fc)',
              padding: '8px 15px',
              borderRadius: '20px',
              color: 'white',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              ⏱️ {totalHours.toFixed(1)}h studied
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px 40px' }}>
        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: '15px',
          marginBottom: '30px',
          flexWrap: 'wrap',
          justifyContent: 'center'
        }}>
          {[
            { id: 'home', label: 'Home', icon: <Heart size={18} /> },
            { id: 'ai-study', label: 'AI Study', icon: <Brain size={18} /> },
            { id: 'study', label: 'Study Timer', icon: <Clock size={18} /> },
            { id: 'journal', label: 'Journal', icon: <BookOpen size={18} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setCurrentPage(tab.id)}
              style={{
                padding: '12px 24px',
                background: currentPage === tab.id
                  ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                  : cardBg,
                color: currentPage === tab.id ? 'white' : textColor,
                border: 'none',
                borderRadius: '15px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s',
                boxShadow: '0 2px 10px rgba(221, 160, 221, 0.2)'
              }}
              onMouseOver={(e) => !currentPage === tab.id && (e.target.style.transform = 'translateY(-2px)')}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Home Page */}
        {currentPage === 'home' && (
          <div style={{ display: 'grid', gap: '25px', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            <div style={{
              background: cardBg,
              borderRadius: '20px',
              padding: '30px',
              boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
              textAlign: 'center'
            }}>
              <Sparkles size={40} color="#c084fc" style={{ marginBottom: '15px' }} />
              <h3 style={{ color: textColor, fontSize: '20px', marginBottom: '15px' }}>Daily Motivation</h3>
              <p style={{ color: textSecondary, fontSize: '16px', lineHeight: '1.6' }}>{dailyQuote}</p>
            </div>

            <div style={{
              background: cardBg,
              borderRadius: '20px',
              padding: '30px',
              boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)'
            }}>
              <Award size={40} color="#ffc0cb" style={{ marginBottom: '15px' }} />
              <h3 style={{ color: textColor, fontSize: '20px', marginBottom: '15px' }}>Your Progress</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #ffd1dc, #e6e6fa)',
                  padding: '15px',
                  borderRadius: '12px',
                  color: '#6b21a8',
                  fontWeight: '600'
                }}>
                  🔥 Streak: {studyStreak} days
                </div>
                <div style={{
                  background: 'linear-gradient(135deg, #e6e6fa, #dda0dd)',
                  padding: '15px',
                  borderRadius: '12px',
                  color: '#6b21a8',
                  fontWeight: '600'
                }}>
                  ⏰ Hours Studied: {totalHours.toFixed(1)}h
                </div>
              </div>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, #ffc0cb, #e6e6fa)',
              borderRadius: '20px',
              padding: '30px',
              boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
              textAlign: 'center'
            }}>
              <Heart size={40} color="white" style={{ marginBottom: '15px' }} />
              <h3 style={{ color: 'white', fontSize: '20px', marginBottom: '15px' }}>Remember</h3>
              <p style={{ color: 'white', fontSize: '16px', lineHeight: '1.6' }}>
                Every hour you study brings you closer to wearing that white coat. Keep shining, future doctor! ✨
              </p>
            </div>
          </div>
        )}

        {/* AI Study Page */}
        {currentPage === 'ai-study' && (
          <AIStudyMode
            userName={userName}
            isDarkMode={isDarkMode}
            geminiApiKey={geminiApiKey}
            isApiKeySet={isApiKeySet}
            setIsApiKeySet={setIsApiKeySet}
            setGeminiApiKey={setGeminiApiKey}
          />
        )}

        {/* Study Timer Page */}
        {currentPage === 'study' && (
          <div style={{
            background: cardBg,
            borderRadius: '20px',
            padding: '40px',
            boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
            maxWidth: '600px',
            margin: '0 auto',
            textAlign: 'center'
          }}>
            <Clock size={50} color="#c084fc" style={{ marginBottom: '20px' }} />
            <h2 style={{ color: textColor, fontSize: '28px', marginBottom: '15px' }}>Focus Buddy Timer</h2>
            <p style={{ color: textSecondary, marginBottom: '30px' }}>
              I'll study with you — let's both stay focused 👩‍⚕️💪
            </p>

            <div style={{
              fontSize: '72px',
              fontWeight: 'bold',
              color: '#c084fc',
              marginBottom: '30px',
              fontFamily: 'monospace'
            }}>
              {String(timerMinutes).padStart(2, '0')}:{String(timerSeconds).padStart(2, '0')}
            </div>

            {!isTimerRunning && (
              <div style={{ marginBottom: '25px' }}>
                <label style={{ color: textColor, fontSize: '16px', marginBottom: '10px', display: 'block' }}>
                  Set Timer (minutes):
                </label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(parseInt(e.target.value) || 25)}
                  style={{
                    width: '120px',
                    padding: '10px',
                    fontSize: '18px',
                    border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
                    background: isDarkMode ? '#0f1419' : 'white',
                    color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
                    borderRadius: '10px',
                    outline: 'none',
                    textAlign: 'center',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {!isTimerRunning ? (
                <button
                  onClick={startTimer}
                  style={{
                    padding: '15px 40px',
                    background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '15px',
                    fontSize: '18px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 5px 15px rgba(221, 160, 221, 0.3)',
                    transition: 'transform 0.2s'
                  }}
                  onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  Start 🚀
                </button>
              ) : (
                <button
                  onClick={pauseTimer}
                  style={{
                    padding: '15px 40px',
                    background: 'linear-gradient(135deg, #e6e6fa, #c084fc)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '15px',
                    fontSize: '18px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 5px 15px rgba(221, 160, 221, 0.3)',
                    transition: 'transform 0.2s'
                  }}
                  onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  Pause ⏸️
                </button>
              )}
              <button
                onClick={resetTimer}
                style={{
                  padding: '15px 40px',
                  background: 'rgba(221, 160, 221, 0.3)',
                  color: textColor,
                  border: 'none',
                  borderRadius: '15px',
                  fontSize: '18px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                Reset 🔄
              </button>
            </div>

            {isTimerRunning && (
              <div style={{
                marginTop: '30px',
                padding: '20px',
                background: 'linear-gradient(135deg, #ffd1dc, #e6e6fa)',
                borderRadius: '15px',
                color: '#6b21a8',
                fontSize: '16px',
                fontWeight: '600'
              }}>
                💪 You're doing great! Stay focused, {userName}!
              </div>
            )}
          </div>
        )}

        {/* Journal Page */}
        {currentPage === 'journal' && (
          <div style={{
            background: cardBg,
            borderRadius: '20px',
            padding: '40px',
            boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
            maxWidth: '700px',
            margin: '0 auto'
          }}>
            <BookOpen size={50} color="#c084fc" style={{ marginBottom: '20px' }} />
            <h2 style={{ color: textColor, fontSize: '28px', marginBottom: '15px' }}>Reflection Journal</h2>
            <p style={{ color: textSecondary, marginBottom: '25px' }}>
              How are you feeling today? Share your thoughts, and I'll be here to listen 💜
            </p>

            <textarea
              value={journalEntry}
              onChange={(e) => setJournalEntry(e.target.value)}
              placeholder="Write about your day, your feelings, or anything on your mind..."
              style={{
                width: '100%',
                minHeight: '150px',
                padding: '20px',
                fontSize: '16px',
                border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
                background: isDarkMode ? '#0f1419' : 'white',
                color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
                borderRadius: '15px',
                outline: 'none',
                fontFamily: 'inherit',
                resize: 'vertical',
                marginBottom: '20px'
              }}
            />

            <button
              onClick={handleJournalSubmit}
              disabled={isLoadingJournal || !journalEntry.trim() || !geminiApiKey}
              style={{
                width: '100%',
                padding: '15px',
                background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                fontSize: '18px',
                fontWeight: '600',
                cursor: (isLoadingJournal || !journalEntry.trim() || !geminiApiKey) ? 'not-allowed' : 'pointer',
                boxShadow: '0 5px 15px rgba(221, 160, 221, 0.3)',
                opacity: (isLoadingJournal || !journalEntry.trim() || !geminiApiKey) ? 0.6 : 1,
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => !(isLoadingJournal || !journalEntry.trim() || !geminiApiKey) && (e.target.style.transform = 'translateY(-2px)')}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              {isLoadingJournal ? 'Thinking...' : !geminiApiKey ? 'Set API Key First' : 'Share Your Thoughts 💭'}
            </button>

            {journalResponse && (
              <div style={{
                marginTop: '25px',
                padding: '25px',
                background: 'linear-gradient(135deg, #ffd1dc, #e6e6fa)',
                borderRadius: '15px',
                borderLeft: '5px solid #c084fc'
              }}>
                <p style={{ color: '#6b21a8', fontSize: '16px', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                  {journalResponse}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Streak Popup */}
      {showStreakPopup && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 1000
        }} onClick={() => setShowStreakPopup(false)}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            padding: '40px',
            maxWidth: '500px',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(221, 160, 221, 0.4)'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '80px', marginBottom: '20px', animation: 'pulse 1s infinite' }}>🎉</div>
            <h3 style={{ color: '#c084fc', fontSize: '28px', marginBottom: '15px' }}>
              {studyStreak} Days Streak!
            </h3>
            <p style={{ color: '#6b21a8', fontSize: '18px', lineHeight: '1.8', marginBottom: '30px' }}>
              {streakMessages[Math.min(Math.floor(studyStreak / 7) - 1, 3)]?.message.replace('{name}', userName)}
            </p>
            <button
              onClick={() => setShowStreakPopup(false)}
              style={{
                padding: '12px 30px',
                background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'transform 0.2s'
              }}
              onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              Keep Going! 💪
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NEETStudyCompanion;