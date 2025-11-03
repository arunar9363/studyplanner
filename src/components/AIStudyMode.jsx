// src/components/AIStudyMode.jsx
import React, { useState } from 'react';
import { Lightbulb, GraduationCap, Zap, FileText, Send, Brain } from 'lucide-react';
import { callGeminiAPI, parseQuizQuestions, parseFlashcards } from '../services/geminiApi';

const AIStudyMode = ({
  userName,
  isDarkMode,
  geminiApiKey,
  isApiKeySet,
  setIsApiKeySet,
  setGeminiApiKey
}) => {
  const [studyMode, setStudyMode] = useState('doubt');
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Chat states
  const [chatMessages, setChatMessages] = useState([]);

  // Quiz states
  const [quizTopic, setQuizTopic] = useState('');
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [quizScore, setQuizScore] = useState(0);
  const [showQuizResult, setShowQuizResult] = useState(false);

  // Flashcard states
  const [flashcards, setFlashcards] = useState([]);
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState(0);
  const [showFlashcardAnswer, setShowFlashcardAnswer] = useState(false);

  const cardBg = isDarkMode ? '#16213e' : 'rgba(255, 255, 255, 0.95)';
  const textColor = isDarkMode ? '#e9d5ff' : '#9333ea';
  const textSecondary = isDarkMode ? '#c084fc' : '#6b21a8';

  const handleDoubtSolver = async () => {
    if (!currentMessage.trim()) return;

    const userMessage = { type: 'user', text: currentMessage };
    setChatMessages(prev => [...prev, userMessage]);
    setCurrentMessage('');

    const systemInstruction = `You are a caring NEET exam preparation tutor. Provide clear, concise explanations for Physics, Chemistry, and Biology questions. Focus on NEET-level understanding. Be encouraging and supportive. Keep responses under 200 words unless more detail is needed.`;

    setIsLoading(true);
    const response = await callGeminiAPI(currentMessage, geminiApiKey, systemInstruction);
    setIsLoading(false);

    const aiMessage = { type: 'ai', text: response };
    setChatMessages(prev => [...prev, aiMessage]);
  };

  const handleQuizGeneration = async () => {
    if (!quizTopic.trim()) return;

    const prompt = `Generate 5 NEET multiple choice questions on: "${quizTopic}". 
Format as:
Q1: question text?
A) option1
B) option2
C) option3
D) option4
Correct: A

Continue for Q2-Q5. Make them challenging but fair.`;

    setIsLoading(true);
    const response = await callGeminiAPI(prompt, geminiApiKey);
    setIsLoading(false);

    const questions = parseQuizQuestions(response);
    if (questions.length > 0) {
      setQuizQuestions(questions);
      setCurrentQuestionIndex(0);
      setQuizScore(0);
      setShowQuizResult(false);
    } else {
      alert('Could not parse questions. Try a simpler topic.');
    }
  };

  const handleQuizAnswer = () => {
    if (currentQuestionIndex >= quizQuestions.length) return;

    const currentQ = quizQuestions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQ.correct;

    if (isCorrect) {
      setQuizScore(prev => prev + 1);
    }

    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer('');
    } else {
      setShowQuizResult(true);
    }
  };

  const handleFlashcardGeneration = async () => {
    if (!currentMessage.trim()) return;

    const prompt = `Create 6 flashcards on "${currentMessage}".
Format as:
CARD 1
Q: question?
A: answer

CARD 2
Q: question?
A: answer

Continue for CARD 3-6. NEET-focused.`;

    setIsLoading(true);
    const response = await callGeminiAPI(prompt, geminiApiKey);
    setIsLoading(false);

    const cards = parseFlashcards(response);
    if (cards.length > 0) {
      setFlashcards(cards);
      setCurrentFlashcardIndex(0);
      setShowFlashcardAnswer(false);
      setCurrentMessage('');
    } else {
      alert('Could not create flashcards. Try again.');
    }
  };

  const handleNotesSummary = async () => {
    if (!currentMessage.trim()) return;

    const userMessage = { type: 'user', text: currentMessage.substring(0, 100) + '...' };
    setChatMessages(prev => [...prev, userMessage]);

    const prompt = `Summarize these NEET notes into key bullet points:\n\n${currentMessage}`;
    setIsLoading(true);
    const response = await callGeminiAPI(prompt, geminiApiKey);
    setIsLoading(false);

    const aiMessage = { type: 'ai', text: response };
    setChatMessages(prev => [...prev, aiMessage]);
    setCurrentMessage('');
  };

  if (!isApiKeySet) {
    return (
      <div style={{
        background: cardBg,
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
        textAlign: 'center',
        maxWidth: '600px',
        margin: '0 auto'
      }}>
        <Brain size={50} color="#c084fc" style={{ marginBottom: '20px' }} />
        <h2 style={{ color: textColor, fontSize: '28px', marginBottom: '15px' }}>AI Study Assistant</h2>
        <p style={{ color: textSecondary, marginBottom: '25px' }}>
          Enter your Gemini API key to unlock AI-powered features
        </p>
        <input
          type="password"
          placeholder="Enter your Gemini API Key"
          value={geminiApiKey}
          onChange={(e) => setGeminiApiKey(e.target.value)}
          style={{
            width: '100%',
            padding: '15px',
            fontSize: '16px',
            border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
            background: isDarkMode ? '#0f1419' : 'white',
            color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
            borderRadius: '15px',
            outline: 'none',
            marginBottom: '20px',
            fontFamily: 'inherit'
          }}
        />
        <button
          onClick={() => geminiApiKey && setIsApiKeySet(true)}
          style={{
            padding: '15px 40px',
            background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
            color: 'white',
            border: 'none',
            borderRadius: '15px',
            fontSize: '18px',
            fontWeight: '600',
            cursor: geminiApiKey ? 'pointer' : 'not-allowed',
            opacity: geminiApiKey ? 1 : 0.6
          }}
        >
          Start Learning 🚀
        </button>
        <p style={{ color: textSecondary, marginTop: '20px', fontSize: '14px' }}>
          Get your free API key from{' '}
          <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer"
            style={{ color: '#c084fc', textDecoration: 'underline' }}>
            Google AI Studio
          </a>
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Study Mode Selector */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '15px',
        marginBottom: '25px'
      }}>
        {[
          { id: 'doubt', label: 'Doubt Solver', icon: <Lightbulb size={20} /> },
          { id: 'quiz', label: 'Quiz Mode', icon: <GraduationCap size={20} /> },
          { id: 'flashcard', label: 'Flashcards', icon: <Zap size={20} /> },
          { id: 'notes', label: 'Notes Summary', icon: <FileText size={20} /> }
        ].map(mode => (
          <button
            key={mode.id}
            onClick={() => {
              setStudyMode(mode.id);
              setChatMessages([]);
              setQuizQuestions([]);
              setFlashcards([]);
              setCurrentMessage('');
            }}
            style={{
              padding: '15px',
              background: studyMode === mode.id
                ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                : cardBg,
              color: studyMode === mode.id ? 'white' : textColor,
              border: 'none',
              borderRadius: '15px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 2px 10px rgba(221, 160, 221, 0.2)'
            }}
          >
            {mode.icon}
            {mode.label}
          </button>
        ))}
      </div>

      {/* Doubt Solver */}
      {studyMode === 'doubt' && (
        <DoubSolverMode
          chatMessages={chatMessages}
          currentMessage={currentMessage}
          setCurrentMessage={setCurrentMessage}
          handleDoubtSolver={handleDoubtSolver}
          isLoading={isLoading}
          isDarkMode={isDarkMode}
          cardBg={cardBg}
          textColor={textColor}
          textSecondary={textSecondary}
        />
      )}

      {/* Quiz Mode */}
      {studyMode === 'quiz' && (
        <QuizMode
          quizTopic={quizTopic}
          setQuizTopic={setQuizTopic}
          quizQuestions={quizQuestions}
          currentQuestionIndex={currentQuestionIndex}
          selectedAnswer={selectedAnswer}
          setSelectedAnswer={setSelectedAnswer}
          quizScore={quizScore}
          showQuizResult={showQuizResult}
          handleQuizGeneration={handleQuizGeneration}
          handleQuizAnswer={handleQuizAnswer}
          isLoading={isLoading}
          userName={userName}
          isDarkMode={isDarkMode}
          cardBg={cardBg}
          textColor={textColor}
          textSecondary={textSecondary}
          setQuizQuestions={setQuizQuestions}
          setShowQuizResult={setShowQuizResult}
        />
      )}

      {/* Flashcard Mode */}
      {studyMode === 'flashcard' && (
        <FlashcardMode
          flashcards={flashcards}
          currentFlashcardIndex={currentFlashcardIndex}
          setCurrentFlashcardIndex={setCurrentFlashcardIndex}
          showFlashcardAnswer={showFlashcardAnswer}
          setShowFlashcardAnswer={setShowFlashcardAnswer}
          currentMessage={currentMessage}
          setCurrentMessage={setCurrentMessage}
          handleFlashcardGeneration={handleFlashcardGeneration}
          isLoading={isLoading}
          isDarkMode={isDarkMode}
          cardBg={cardBg}
          textColor={textColor}
          textSecondary={textSecondary}
          setFlashcards={setFlashcards}
        />
      )}

      {/* Notes Summary Mode */}
      {studyMode === 'notes' && (
        <NotesSummaryMode
          chatMessages={chatMessages}
          currentMessage={currentMessage}
          setCurrentMessage={setCurrentMessage}
          handleNotesSummary={handleNotesSummary}
          isLoading={isLoading}
          isDarkMode={isDarkMode}
          cardBg={cardBg}
          textColor={textColor}
          textSecondary={textSecondary}
        />
      )}
    </div>
  );
};

// Doubt Solver Component
const DoubSolverMode = ({
  chatMessages, currentMessage, setCurrentMessage, handleDoubtSolver, isLoading,
  isDarkMode, cardBg, textColor, textSecondary
}) => {
  return (
    <div style={{
      background: cardBg,
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)'
    }}>
      <h3 style={{ color: textColor, fontSize: '24px', marginBottom: '20px' }}>
        🧠 Ask Your Doubts
      </h3>
      <div style={{
        maxHeight: '400px',
        overflowY: 'auto',
        marginBottom: '20px',
        padding: '15px',
        background: isDarkMode ? '#0f1419' : '#f9f9f9',
        borderRadius: '15px'
      }}>
        {chatMessages.length === 0 ? (
          <p style={{ color: textSecondary, textAlign: 'center', padding: '20px' }}>
            Ask any NEET question - Physics, Chemistry, or Biology! 📚
          </p>
        ) : (
          chatMessages.map((msg, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: '15px',
                padding: '15px',
                borderRadius: '12px',
                background: msg.type === 'user'
                  ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                  : isDarkMode ? '#16213e' : 'white',
                color: msg.type === 'user' ? 'white' : textSecondary,
                marginLeft: msg.type === 'user' ? '20%' : '0',
                marginRight: msg.type === 'ai' ? '20%' : '0'
              }}
            >
              <strong>{msg.type === 'user' ? 'You' : 'AI Tutor'}:</strong>
              <p style={{ margin: '8px 0 0 0', lineHeight: '1.6' }}>{msg.text}</p>
            </div>
          ))
        )}
        {isLoading && (
          <div style={{ textAlign: 'center', color: textColor, padding: '20px' }}>
            <div style={{ fontSize: '24px' }}>🤔</div>
            <p>Thinking...</p>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="Ask your question here..."
          value={currentMessage}
          onChange={(e) => setCurrentMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleDoubtSolver()}
          style={{
            flex: 1,
            padding: '15px',
            fontSize: '16px',
            border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
            background: isDarkMode ? '#0f1419' : 'white',
            color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
            borderRadius: '15px',
            outline: 'none',
            fontFamily: 'inherit'
          }}
        />
        <button
          onClick={handleDoubtSolver}
          disabled={isLoading}
          style={{
            padding: '15px 30px',
            background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
            color: 'white',
            border: 'none',
            borderRadius: '15px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1
          }}
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

// Quiz Mode Component
const QuizMode = ({
  quizTopic, quizQuestions, currentQuestionIndex, selectedAnswer,
  setSelectedAnswer, quizScore, showQuizResult, handleQuizGeneration,
  handleQuizAnswer, isLoading, userName, isDarkMode, cardBg, textColor, textSecondary,
  setQuizQuestions, setQuizTopic, setShowQuizResult
}) => {
  return (
    <div style={{
      background: cardBg,
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)'
    }}>
      <h3 style={{ color: textColor, fontSize: '24px', marginBottom: '20px' }}>
        📘 NEET Quiz Generator
      </h3>

      {quizQuestions.length === 0 ? (
        <div>
          <p style={{ color: textSecondary, marginBottom: '20px' }}>
            Choose a topic to generate NEET-style questions!
          </p>
          <input
            type="text"
            placeholder="E.g., Cell Division, Photosynthesis..."
            value={quizTopic}
            onChange={(e) => setQuizTopic(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleQuizGeneration()}
            style={{
              width: '100%',
              padding: '15px',
              fontSize: '16px',
              border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
              background: isDarkMode ? '#0f1419' : 'white',
              color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
              borderRadius: '15px',
              outline: 'none',
              marginBottom: '20px',
              fontFamily: 'inherit'
            }}
          />
          <button
            onClick={handleQuizGeneration}
            disabled={isLoading || !quizTopic.trim()}
            style={{
              width: '100%',
              padding: '15px',
              background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
              color: 'white',
              border: 'none',
              borderRadius: '15px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: isLoading || !quizTopic.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !quizTopic.trim() ? 0.6 : 1
            }}
          >
            {isLoading ? 'Generating...' : 'Generate Quiz 🎯'}
          </button>
        </div>
      ) : showQuizResult ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>
            {quizScore >= 4 ? '🎉' : quizScore >= 3 ? '👏' : '💪'}
          </div>
          <h3 style={{ color: textColor, fontSize: '28px', marginBottom: '15px' }}>
            Quiz Complete!
          </h3>
          <p style={{ color: textSecondary, fontSize: '20px', marginBottom: '30px' }}>
            Your Score: {quizScore}/{quizQuestions.length}
          </p>
          <p style={{ color: textSecondary, marginBottom: '30px' }}>
            {quizScore >= 4
              ? `Amazing work, ${userName}! You're mastering this! 🌟`
              : quizScore >= 3
                ? `Good job, ${userName}! Keep practicing! 💜`
                : `Don't worry, ${userName}! Keep learning! 🌱`}
          </p>
          <button
            onClick={() => {
              setQuizQuestions([]);
              setQuizTopic('');
              setShowQuizResult(false);
            }}
            style={{
              padding: '15px 40px',
              background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
              color: 'white',
              border: 'none',
              borderRadius: '15px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            New Quiz 🔄
          </button>
        </div>
      ) : (
        <div>
          <div style={{
            background: isDarkMode ? '#0f1419' : '#f9f9f9',
            padding: '20px',
            borderRadius: '15px',
            marginBottom: '20px'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '15px',
              color: textColor,
              fontWeight: '600'
            }}>
              <span>Q {currentQuestionIndex + 1}/{quizQuestions.length}</span>
              <span>Score: {quizScore}</span>
            </div>
            <p style={{
              color: textSecondary,
              fontSize: '18px',
              lineHeight: '1.6',
              marginBottom: '25px'
            }}>
              {quizQuestions[currentQuestionIndex]?.question}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {['A', 'B', 'C', 'D'].map((opt, idx) => (
                <button
                  key={opt}
                  onClick={() => setSelectedAnswer(opt)}
                  style={{
                    padding: '15px',
                    background: selectedAnswer === opt
                      ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                      : isDarkMode ? '#16213e' : 'white',
                    color: selectedAnswer === opt ? 'white' : textSecondary,
                    border: `2px solid ${selectedAnswer === opt ? '#dda0dd' : (isDarkMode ? '#c084fc' : '#e9d5ff')}`,
                    borderRadius: '12px',
                    fontSize: '16px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.3s',
                    fontFamily: 'inherit'
                  }}
                >
                  <strong>{opt})</strong> {quizQuestions[currentQuestionIndex]?.options[idx]}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={handleQuizAnswer}
            disabled={!selectedAnswer}
            style={{
              width: '100%',
              padding: '15px',
              background: selectedAnswer
                ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                : 'rgba(221, 160, 221, 0.3)',
              color: 'white',
              border: 'none',
              borderRadius: '15px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: selectedAnswer ? 'pointer' : 'not-allowed'
            }}
          >
            {currentQuestionIndex < quizQuestions.length - 1 ? 'Next →' : 'Finish ✓'}
          </button>
        </div>
      )}
    </div>
  );
};

// Flashcard Mode Component
const FlashcardMode = ({
  flashcards, currentFlashcardIndex, setCurrentFlashcardIndex, showFlashcardAnswer,
  setShowFlashcardAnswer, currentMessage, setCurrentMessage, handleFlashcardGeneration,
  isLoading, isDarkMode, cardBg, textColor, textSecondary, setFlashcards
}) => {
  return (
    <div style={{
      background: cardBg,
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)'
    }}>
      <h3 style={{ color: textColor, fontSize: '24px', marginBottom: '20px' }}>
        ✨ Smart Flashcards
      </h3>

      {flashcards.length === 0 ? (
        <div>
          <p style={{ color: textSecondary, marginBottom: '20px' }}>
            Enter a topic to generate flashcards!
          </p>
          <input
            type="text"
            placeholder="E.g., Cell Division, Photosynthesis..."
            value={currentMessage}
            onChange={(e) => setCurrentMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleFlashcardGeneration()}
            style={{
              width: '100%',
              padding: '15px',
              fontSize: '16px',
              border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
              background: isDarkMode ? '#0f1419' : 'white',
              color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
              borderRadius: '15px',
              outline: 'none',
              marginBottom: '20px',
              fontFamily: 'inherit'
            }}
          />
          <button
            onClick={handleFlashcardGeneration}
            disabled={isLoading || !currentMessage.trim()}
            style={{
              width: '100%',
              padding: '15px',
              background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
              color: 'white',
              border: 'none',
              borderRadius: '15px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: isLoading || !currentMessage.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !currentMessage.trim() ? 0.6 : 1
            }}
          >
            {isLoading ? 'Creating...' : 'Create Flashcards ⚡'}
          </button>
        </div>
      ) : (
        <div>
          <div style={{
            textAlign: 'center',
            color: textColor,
            fontWeight: '600',
            marginBottom: '20px'
          }}>
            Card {currentFlashcardIndex + 1}/{flashcards.length}
          </div>
          <div
            onClick={() => setShowFlashcardAnswer(!showFlashcardAnswer)}
            style={{
              background: showFlashcardAnswer
                ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                : 'linear-gradient(135deg, #e6e6fa, #c084fc)',
              padding: '60px 40px',
              borderRadius: '20px',
              minHeight: '300px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              marginBottom: '20px',
              boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)',
              transition: 'transform 0.3s'
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: '14px',
                color: 'white',
                marginBottom: '15px',
                opacity: 0.9
              }}>
                {showFlashcardAnswer ? 'Answer' : 'Question'}
              </div>
              <p style={{
                fontSize: '20px',
                color: 'white',
                lineHeight: '1.6',
                margin: 0
              }}>
                {showFlashcardAnswer
                  ? flashcards[currentFlashcardIndex]?.answer
                  : flashcards[currentFlashcardIndex]?.question}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '15px' }}>
            <button
              onClick={() => {
                setCurrentFlashcardIndex(Math.max(0, currentFlashcardIndex - 1));
                setShowFlashcardAnswer(false);
              }}
              disabled={currentFlashcardIndex === 0}
              style={{
                flex: 1,
                padding: '15px',
                background: currentFlashcardIndex === 0
                  ? 'rgba(221, 160, 221, 0.3)'
                  : cardBg,
                color: textColor,
                border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
                borderRadius: '15px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: currentFlashcardIndex === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              ← Previous
            </button>
            <button
              onClick={() => {
                if (currentFlashcardIndex < flashcards.length - 1) {
                  setCurrentFlashcardIndex(currentFlashcardIndex + 1);
                  setShowFlashcardAnswer(false);
                } else {
                  setFlashcards([]);
                  setCurrentFlashcardIndex(0);
                }
              }}
              style={{
                flex: 1,
                padding: '15px',
                background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {currentFlashcardIndex < flashcards.length - 1 ? 'Next →' : 'New Set 🔄'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Notes Summary Component
const NotesSummaryMode = ({
  chatMessages, currentMessage, setCurrentMessage, handleNotesSummary, isLoading,
  isDarkMode, cardBg, textColor, textSecondary
}) => {
  return (
    <div style={{
      background: cardBg,
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 10px 30px rgba(221, 160, 221, 0.3)'
    }}>
      <h3 style={{ color: textColor, fontSize: '24px', marginBottom: '20px' }}>
        ✍️ Notes Summarizer
      </h3>
      <div style={{
        maxHeight: '400px',
        overflowY: 'auto',
        marginBottom: '20px',
        padding: '15px',
        background: isDarkMode ? '#0f1419' : '#f9f9f9',
        borderRadius: '15px'
      }}>
        {chatMessages.length === 0 ? (
          <p style={{ color: textSecondary, textAlign: 'center', padding: '20px' }}>
            Paste your notes for quick summaries! 📝
          </p>
        ) : (
          chatMessages.map((msg, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: '15px',
                padding: '15px',
                borderRadius: '12px',
                background: msg.type === 'user'
                  ? 'linear-gradient(135deg, #ffc0cb, #dda0dd)'
                  : isDarkMode ? '#16213e' : 'white',
                color: msg.type === 'user' ? 'white' : textSecondary
              }}
            >
              <strong>{msg.type === 'user' ? 'Your Notes' : 'Summary'}:</strong>
              <p style={{ margin: '8px 0 0 0', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                {msg.text}
              </p>
            </div>
          ))
        )}
        {isLoading && (
          <div style={{ textAlign: 'center', color: textColor, padding: '20px' }}>
            <div style={{ fontSize: '24px' }}>📝</div>
            <p>Summarizing...</p>
          </div>
        )}
      </div>
      <textarea
        placeholder="Paste your notes here..."
        value={currentMessage}
        onChange={(e) => setCurrentMessage(e.target.value)}
        style={{
          width: '100%',
          minHeight: '150px',
          padding: '15px',
          fontSize: '16px',
          border: `2px solid ${isDarkMode ? '#c084fc' : '#e9d5ff'}`,
          background: isDarkMode ? '#0f1419' : 'white',
          color: isDarkMode ? '#e9d5ff' : '#1a1a2e',
          borderRadius: '15px',
          outline: 'none',
          fontFamily: 'inherit',
          resize: 'vertical',
          marginBottom: '15px'
        }}
      />
      <button
        onClick={handleNotesSummary}
        disabled={isLoading || !currentMessage.trim()}
        style={{
          width: '100%',
          padding: '15px',
          background: 'linear-gradient(135deg, #ffc0cb, #dda0dd)',
          color: 'white',
          border: 'none',
          borderRadius: '15px',
          fontSize: '18px',
          fontWeight: '600',
          cursor: isLoading || !currentMessage.trim() ? 'not-allowed' : 'pointer',
          opacity: isLoading || !currentMessage.trim() ? 0.6 : 1
        }}
      >
        {isLoading ? 'Summarizing...' : 'Summarize Notes 📚'}
      </button>
    </div>
  );
};

export default AIStudyMode;