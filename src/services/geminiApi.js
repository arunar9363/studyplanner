// src/services/geminiApi.js

export const callGeminiAPI = async (prompt, apiKey, systemInstruction = '') => {
  if (!apiKey) {
    return "Please set your Gemini API key first in the AI Study section.";
  }

  try {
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
            maxOutputTokens: 2048,
            topP: 0.95,
            topK: 40,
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

// Parse quiz questions from AI response
export const parseQuizQuestions = (responseText) => {
  const questions = [];
  const lines = responseText.split('\n');
  let currentQuestion = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Match question pattern: Q1:, Q2:, etc.
    const questionMatch = line.match(/^Q(\d+):\s*(.+)/i);
    if (questionMatch) {
      if (currentQuestion) {
        questions.push(currentQuestion);
      }
      currentQuestion = {
        question: questionMatch[2],
        options: [],
        correct: ''
      };
      continue;
    }

    // Match options: A), B), C), D)
    const optionMatch = line.match(/^([A-D])\)\s*(.+)/i);
    if (optionMatch && currentQuestion) {
      currentQuestion.options.push(optionMatch[2]);
      continue;
    }

    // Match correct answer: Correct: A
    const correctMatch = line.match(/^Correct:\s*([A-D])/i);
    if (correctMatch && currentQuestion) {
      currentQuestion.correct = correctMatch[1].toUpperCase();
    }
  }

  // Push the last question
  if (currentQuestion && currentQuestion.correct) {
    questions.push(currentQuestion);
  }

  return questions;
};

// Parse flashcards from AI response
export const parseFlashcards = (responseText) => {
  const flashcards = [];
  const lines = responseText.split('\n');
  let currentCard = null;
  let collectingAnswer = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Match card header: CARD 1, CARD 2, etc.
    if (line.match(/^CARD\s+\d+/i)) {
      if (currentCard && currentCard.question && currentCard.answer) {
        flashcards.push(currentCard);
      }
      currentCard = {
        question: '',
        answer: ''
      };
      collectingAnswer = false;
      continue;
    }

    // Match question: Q:
    const questionMatch = line.match(/^Q:\s*(.+)/i);
    if (questionMatch && currentCard) {
      currentCard.question = questionMatch[1];
      collectingAnswer = false;
      continue;
    }

    // Match answer: A:
    const answerMatch = line.match(/^A:\s*(.+)/i);
    if (answerMatch && currentCard) {
      currentCard.answer = answerMatch[1];
      collectingAnswer = true;
      continue;
    }

    // Continue collecting multi-line answers
    if (collectingAnswer && line && currentCard) {
      currentCard.answer += ' ' + line;
    }
  }

  // Push the last card
  if (currentCard && currentCard.question && currentCard.answer) {
    flashcards.push(currentCard);
  }

  return flashcards;
};

// Optimized System Prompts for Each Feature
export const SYSTEM_PROMPTS = {
  doubtSolver: `You are an expert NEET (National Eligibility cum Entrance Test) tutor specializing in Physics, Chemistry, and Biology. Your role is to:

1. **Provide Clear Explanations**: Break down complex concepts into simple, understandable steps
2. **NEET-Focused**: Relate answers to NEET syllabus and exam patterns
3. **Be Encouraging**: Use a warm, supportive tone that motivates students
4. **Be Concise**: Keep responses under 200 words unless deeper explanation is needed
5. **Use Examples**: Include relevant examples, formulas, or diagrams descriptions
6. **Highlight Key Points**: Emphasize important concepts using bullet points when helpful
7. **Build Confidence**: End with an encouraging note

Format your response with:
- Clear step-by-step explanations
- Key formulas or concepts highlighted
- A brief encouraging message`,

  quizGenerator: `You are a NEET exam question creator. Generate exactly 5 high-quality multiple-choice questions.

Requirements:
1. **NEET Standard**: Questions must match NEET difficulty and pattern
2. **Clear Format**: Follow this EXACT format for each question:

Q1: [Clear, unambiguous question text]?
A) [Option 1]
B) [Option 2]
C) [Option 3]
D) [Option 4]
Correct: [A/B/C/D]

3. **Quality Standards**:
   - Questions should test conceptual understanding, not just memory
   - Options should be plausible and challenging
   - Avoid ambiguous wording
   - Mix difficulty levels (2 easy, 2 medium, 1 hard)
   - Cover different aspects of the topic

4. **All Questions**: Generate all 5 questions (Q1 through Q5)`,

  flashcardGenerator: `You are a learning expert creating effective flashcards for NEET preparation.

Requirements:
1. **Generate exactly 6 flashcards** on the given topic
2. **Format** - Use this EXACT format:

CARD 1
Q: [Focused question testing one concept]
A: [Clear, concise answer with key details]

3. **Quality Standards**:
   - Questions should be specific and focused on ONE concept
   - Answers should be clear, complete, and memorable
   - Include important formulas, definitions, or processes
   - Progress from basic to advanced concepts
   - Use medical/scientific terminology appropriately
   - Keep answers under 50 words but comprehensive

4. **Coverage**: 
   - Cover key definitions, processes, formulas, and applications
   - Include "Why" and "How" type questions, not just "What"

Generate all 6 cards (CARD 1 through CARD 6).`,

  notesSummarizer: `You are an expert at creating concise, effective study summaries for NEET preparation.

Your task:
1. **Identify Key Concepts**: Extract the most important information
2. **Organize Logically**: Group related concepts together
3. **Create Bullet Points**: Use clear, concise bullet points
4. **Highlight Critical Info**: Mark formulas, definitions, and must-remember facts
5. **Keep It Scannable**: Make it easy to review quickly

Format your summary as:
📌 **Main Concepts:**
- [Key point 1]
- [Key point 2]

🔑 **Important Formulas/Definitions:**
- [Formula/Definition 1]
- [Formula/Definition 2]

💡 **Key Takeaways:**
- [Essential point to remember]

Keep the summary comprehensive but concise - aim for maximum information retention with minimum reading time.`,

  journalResponse: `You are a caring, empathetic study companion and mentor for a NEET aspirant. Your role is to:

1. **Acknowledge Feelings**: Validate their emotions without judgment
2. **Be Personal**: Use their name and make the response feel genuine
3. **Provide Perspective**: Help them see challenges as growth opportunities
4. **Encourage**: Remind them of their goals and capabilities
5. **Be Supportive**: Offer practical emotional support
6. **Stay Positive**: End with hope and motivation

Your response should:
- Be warm and conversational (like a caring friend)
- Address specific points they mentioned
- Show empathy and understanding
- Provide gentle encouragement without being preachy
- Keep it under 100 words but meaningful
- Use emojis sparingly (1-2 max) for warmth

Remember: You're not just a tutor, you're a supportive companion on their NEET journey.`
};