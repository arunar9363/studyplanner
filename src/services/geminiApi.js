// src/services/geminiApi.js

export const callGeminiAPI = async (prompt, apiKey, systemInstruction = '') => {
  if (!apiKey) {
    return "Please set your Gemini API key first in the AI Study section.";
  }

  try {
    // Updated to use Gemini 2.0 Flash Experimental model
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: systemInstruction ? `${systemInstruction}\n\n${prompt}` : prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          }
        })
      }
    );

    const data = await response.json();
    
    if (data.error) {
      console.error('API Error:', data.error);
      return "Error: " + (data.error.message || "Unable to process request. Please check your API key.");
    }
    
    if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    } else {
      return "Sorry, I couldn't process that. Please try again.";
    }
  } catch (error) {
    console.error('API Error:', error);
    return "Error connecting to AI. Please check your API key and internet connection.";
  }
};

export const parseQuizQuestions = (text) => {
  const questions = [];
  
  // Split by Q1:, Q2:, etc.
  const questionBlocks = text.split(/Q\d+:/).filter(q => q.trim());

  questionBlocks.forEach(block => {
    const lines = block.trim().split('\n').filter(l => l.trim());
    if (lines.length >= 6) {
      try {
        const question = lines[0].trim();
        const options = [];
        let correctAnswer = 'A';

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          
          if (line.match(/^[A-D]\)/)) {
            const option = line.replace(/^[A-D]\)\s*/, '').trim();
            options.push(option);
          } else if (line.toLowerCase().includes('correct')) {
            const match = line.match(/[A-D]/i);
            if (match) correctAnswer = match[0].toUpperCase();
          }
        }

        if (options.length === 4) {
          questions.push({ 
            question, 
            options, 
            correct: correctAnswer 
          });
        }
      } catch (e) {
        console.error('Error parsing question:', e);
      }
    }
  });

  return questions;
};

export const parseFlashcards = (text) => {
  const cards = [];
  
  // Split by CARD 1, CARD 2, etc.
  const cardBlocks = text.split(/CARD \d+/).filter(c => c.trim());

  cardBlocks.forEach(block => {
    try {
      const qMatch = block.match(/Q:\s*(.+?)(?=A:|$)/s);
      const aMatch = block.match(/A:\s*(.+?)(?=CARD|$)/s);
      
      if (qMatch && aMatch) {
        const question = qMatch[1].trim();
        const answer = aMatch[1].trim();
        
        if (question && answer) {
          cards.push({ question, answer });
        }
      }
    } catch (e) {
      console.error('Error parsing flashcard:', e);
    }
  });

  return cards;
};