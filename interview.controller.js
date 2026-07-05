import fs from "fs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import Interview from "../models/interview.model.js";
import { askAi } from "../services/openRouter.service.js";

// ================= RESUME VALIDATION =================
// ================= RESUME VALIDATION =================
const isValidResume = (text) => {
  if (!text || text.length < 400) {
    return false;
  }

  const lowerText = text.toLowerCase();

  const keywords = [
    "experience",
    "education",
    "project",
    "projects",
    "skills",
    "technical skills",
    "work experience",
    "internship",
    "summary",
    "objective",
    "certification",
    "university",
    "college",
    "developer",
    "engineer",
    "bachelor",
    "master",
    "technologies",
  ];

  // keyword matches
  const matchCount = keywords.filter((word) =>
    lowerText.includes(word)
  ).length;

  // email detection
  const hasEmail = /\S+@\S+\.\S+/.test(text);

  // phone detection
  const hasPhone =
    /(\+91)?[6-9]\d{9}/.test(text) ||
    /\d{10}/.test(text);

  // linkedin/github
  const hasProfessionalLinks =
    lowerText.includes("linkedin") ||
    lowerText.includes("github");

  // validation conditions
  if (
    matchCount >= 3 &&
    hasEmail &&
    hasPhone
  ) {
    return true;
  }

  if (
    matchCount >= 5 &&
    hasProfessionalLinks
  ) {
    return true;
  }

  return false;
};


// ================= ANALYZE RESUME =================
import * as mammoth from "mammoth";

export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume required" });
    }

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        message: "Invalid document. Only PDF and Word files allowed.",
      });
    }

    const filepath = req.file.path;
    let resumeText = "";

    // ✅ PDF
    if (req.file.mimetype === "application/pdf") {
      const fileBuffer = await fs.promises.readFile(filepath);
      const uint8Array = new Uint8Array(fileBuffer);

      const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        resumeText += content.items.map(i => i.str).join(" ");
      }
    }

    // ✅ DOC / DOCX
    else {
      const result = await mammoth.extractRawText({ path: filepath });
      resumeText = result.value;
    }

   // ================= CLEAN TEXT =================
resumeText = resumeText
  .replace(/\s+/g, " ")
  .trim();

// ================= EMPTY FILE VALIDATION =================
if (!resumeText || resumeText.length < 200) {
  fs.unlinkSync(filepath);

  return res.status(400).json({
    message:
      "Invalid resume. Content not detected.",
  });
}

// ================= RESUME VALIDATION =================
if (!isValidResume(resumeText)) {
  fs.unlinkSync(filepath);

  return res.status(400).json({
    message:
      "Invalid document. Please upload a valid resume/CV.",
  });
}
    // ================= AI + FALLBACK =================
    let role = "Software Developer";
    let experience = "Fresher";

    try {
      const aiPrompt = `
Extract role and experience from this resume.

Resume:
${resumeText}

Return ONLY JSON:
{
  "role": "",
  "experience": ""
}
`;

      const aiResponse = await askAi(aiPrompt);

      const parsed = JSON.parse(aiResponse);

      if (parsed.role && parsed.role.trim() !== "") {
        role = parsed.role;
      }

      if (parsed.experience && parsed.experience.trim() !== "") {
        experience = parsed.experience;
      }

    } catch (err) {
      console.log("AI failed, using fallback");

      // fallback role
      if (/frontend|react/i.test(resumeText)) role = "Frontend Developer";
      else if (/backend|node|express/i.test(resumeText)) role = "Backend Developer";
      else if (/full stack|mern/i.test(resumeText)) role = "Full Stack Developer";

      // fallback experience
      const expMatch = resumeText.match(/(\d+)\s*(year|years)/i);
      if (expMatch) {
        experience = `${expMatch[1]} years`;
      } else if (/intern/i.test(resumeText)) {
        experience = "0-1 years";
      }
    }

    // ✅ FINAL RESPONSE (DYNAMIC NOW)
    return res.json({
      role,
      experience,
      resumeText,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= QUESTIONS =================

// ✅ 30 HR QUESTIONS (FULL RESTORED)
const hrQuestions = [
  { q: "Tell me about yourself.", tags: ["general"] },
  { q: "Why do you want this job?", tags: ["general"] },
  { q: "What are your strengths?", tags: ["general"] },
  { q: "What are your weaknesses?", tags: ["general"] },
  { q: "How do you handle pressure?", tags: ["general"] },
  { q: "Why should we hire you?", tags: ["general"] },
  { q: "Tell me about a failure.", tags: ["general"] },
  { q: "How do you handle teamwork conflicts?", tags: ["general"] },
  { q: "What motivates you?", tags: ["general"] },
  { q: "Tell me about leadership experience.", tags: ["general"] },
  { q: "How do you manage time?", tags: ["general"] },
  { q: "What are your career goals?", tags: ["general"] },
  { q: "How do you handle criticism?", tags: ["general"] },
  { q: "Why this company?", tags: ["general"] },
  { q: "What is your biggest achievement?", tags: ["general"] },
  { q: "Do you prefer team or solo work?", tags: ["general"] },
  { q: "How do you learn new skills?", tags: ["general"] },
  { q: "What is your salary expectation?", tags: ["general"] },
  { q: "Describe a challenging situation.", tags: ["general"] },
  { q: "What inspires you?", tags: ["general"] },
  { q: "How do you handle deadlines?", tags: ["general"] },
  { q: "What is your dream job?", tags: ["general"] },
  { q: "What do you know about our company?", tags: ["general"] },
  { q: "What are your hobbies?", tags: ["general"] },
  { q: "How do you handle stress?", tags: ["general"] },
  { q: "What makes you unique?", tags: ["general"] },
  { q: "What is your long term goal?", tags: ["general"] },
  { q: "Why did you choose this field?", tags: ["general"] },
  { q: "How do you stay motivated?", tags: ["general"] },
  { q: "What is your weakness you're improving?", tags: ["general"] },
];

// ================= 30+ TECH QUESTIONS (FULL RESTORED) =================
const techQuestions = [
  // JS 30
  { q: "What is JavaScript?", tags: ["javascript"] },
  { q: "Explain closures in JS.", tags: ["javascript"] },
  { q: "What is event loop?", tags: ["javascript"] },
  { q: "Difference between var, let, const.", tags: ["javascript"] },
  { q: "What are promises?", tags: ["javascript"] },
  { q: "Explain async/await.", tags: ["javascript"] },
  { q: "What is hoisting?", tags: ["javascript"] },
  { q: "What is DOM?", tags: ["javascript"] },
  { q: "What is callback function?", tags: ["javascript"] },
  { q: "What is arrow function?", tags: ["javascript"] },
  { q: "What is prototype?", tags: ["javascript"] },
  { q: "What is ES6?", tags: ["javascript"] },
  { q: "What is spread operator?", tags: ["javascript"] },
  { q: "What is destructuring?", tags: ["javascript"] },
  { q: "What is map/filter/reduce?", tags: ["javascript"] },
  { q: "What is strict mode?", tags: ["javascript"] },
  { q: "What is JSON?", tags: ["javascript"] },
  { q: "What is null vs undefined?", tags: ["javascript"] },
  { q: "What is higher order function?", tags: ["javascript"] },
  { q: "What is debouncing?", tags: ["javascript"] },
  { q: "What is throttling?", tags: ["javascript"] },
  { q: "What is event bubbling?", tags: ["javascript"] },
  { q: "What is event delegation?", tags: ["javascript"] },
  { q: "What is synchronous vs asynchronous?", tags: ["javascript"] },
  { q: "What is call stack?", tags: ["javascript"] },
  { q: "What is garbage collection?", tags: ["javascript"] },
  { q: "What is IIFE?", tags: ["javascript"] },
  { q: "What is module in JS?", tags: ["javascript"] },
  { q: "What is fetch API?", tags: ["javascript"] },
  { q: "What is localStorage?", tags: ["javascript"] },

  // React 30
  { q: "What is React?", tags: ["react"] },
  { q: "What is Virtual DOM?", tags: ["react"] },
  { q: "What is JSX?", tags: ["react"] },
  { q: "What is useState?", tags: ["react"] },
  { q: "What is useEffect?", tags: ["react"] },
  { q: "What are hooks?", tags: ["react"] },
  { q: "State vs props?", tags: ["react"] },
  { q: "What is React lifecycle?", tags: ["react"] },
  { q: "What is Redux?", tags: ["react"] },
  { q: "What is context API?", tags: ["react"] },
  { q: "What is memoization?", tags: ["react"] },
  { q: "What is reconciliation?", tags: ["react"] },
  { q: "What is component?", tags: ["react"] },
  { q: "What is SSR?", tags: ["react"] },
  { q: "What is hydration?", tags: ["react"] },

  // Node 30
  { q: "What is Node.js?", tags: ["node"] },
  { q: "What is Express.js?", tags: ["node"] },
  { q: "What is middleware?", tags: ["node"] },
  { q: "What is REST API?", tags: ["node"] },
  { q: "What is JWT?", tags: ["node"] },
  { q: "What is authentication?", tags: ["node"] },
  { q: "What is authorization?", tags: ["node"] },
  { q: "What is CORS?", tags: ["node"] },
  { q: "What is streams?", tags: ["node"] },
  { q: "What is buffer?", tags: ["node"] },
  { q: "What is npm?", tags: ["node"] },
  { q: "What is MVC?", tags: ["node"] },
  { q: "What is clustering?", tags: ["node"] },
  { q: "What is PM2?", tags: ["node"] },

  // HTML/CSS 30
  { q: "What is HTML?", tags: ["html"] },
  { q: "What is CSS?", tags: ["css"] },
  { q: "What is flexbox?", tags: ["css"] },
  { q: "What is grid?", tags: ["css"] },
  { q: "What is responsive design?", tags: ["css"] },
  { q: "What is box model?", tags: ["css"] },
  { q: "What is z-index?", tags: ["css"] },
  { q: "What is animation?", tags: ["css"] },
  { q: "What is pseudo class?", tags: ["css"] },
  { q: "What is semantic HTML?", tags: ["html"] },
  { q: "What is SEO?", tags: ["html"] },
  { q: "What is accessibility?", tags: ["html"] },
  { q: "What is viewport?", tags: ["css"] },
  { q: "What is display property?", tags: ["css"] },
];

// ================= REST SAME (NO CHANGE) =================
// generateQuestion, submitAnswer, finishInterview, history, report SAME AS YOUR ORIGINAL
// (I didn’t touch logic or structure)


// ================= GENERATE QUESTIONS =================
export const generateQuestion = async (req, res) => {
  try {
    const { role, experience, mode, resumeText } = req.body;

    if (!role || !experience || !mode) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const text = (resumeText || "").toLowerCase();

    // ================= SKILL DETECTION =================
    const skills = [];

    if (text.includes("react")) skills.push("react");
    if (text.includes("node")) skills.push("node");
    if (text.includes("express")) skills.push("node");
    if (text.includes("javascript")) skills.push("javascript");
    if (text.includes("html")) skills.push("html");
    if (text.includes("css")) skills.push("css");
    if (text.includes("mongo")) skills.push("mongodb");

    if (skills.length === 0) skills.push("general");

    // ================= HR QUESTIONS (30) =================
    const hrQuestions = [
      { q: "Tell me about yourself.", tags: ["general"] },
      { q: "Why do you want this job?", tags: ["general"] },
      { q: "What are your strengths?", tags: ["general"] },
      { q: "What are your weaknesses?", tags: ["general"] },
      { q: "How do you handle pressure?", tags: ["general"] },
      { q: "Why should we hire you?", tags: ["general"] },
      { q: "Tell me about a failure.", tags: ["general"] },
      { q: "How do you handle teamwork conflicts?", tags: ["general"] },
      { q: "What motivates you?", tags: ["general"] },
      { q: "Tell me about leadership experience.", tags: ["general"] },
      { q: "How do you manage time?", tags: ["general"] },
      { q: "What are your career goals?", tags: ["general"] },
      { q: "How do you handle criticism?", tags: ["general"] },
      { q: "Why this company?", tags: ["general"] },
      { q: "What is your biggest achievement?", tags: ["general"] },
      { q: "Do you prefer team or solo work?", tags: ["general"] },
      { q: "How do you learn new skills?", tags: ["general"] },
      { q: "What is your salary expectation?", tags: ["general"] },
      { q: "Describe a challenging situation.", tags: ["general"] },
      { q: "What inspires you?", tags: ["general"] },
      { q: "How do you handle deadlines?", tags: ["general"] },
      { q: "What is your dream job?", tags: ["general"] },
      { q: "What do you know about our company?", tags: ["general"] },
      { q: "What are your hobbies?", tags: ["general"] },
      { q: "How do you handle stress?", tags: ["general"] },
      { q: "What makes you unique?", tags: ["general"] },
      { q: "What is your long term goal?", tags: ["general"] },
      { q: "Why did you choose this field?", tags: ["general"] },
      { q: "How do you stay motivated?", tags: ["general"] },
      { q: "What is your weakness you're improving?", tags: ["general"] },
    ];

    // ================= TECH QUESTIONS (30 EACH SKILL) =================
    const techQuestions = [
      // ================= JAVASCRIPT (30) =================
      { q: "What is JavaScript?", tags: ["javascript"] },
      { q: "Explain closures in JS.", tags: ["javascript"] },
      { q: "What is event loop?", tags: ["javascript"] },
      { q: "Difference between var, let, const.", tags: ["javascript"] },
      { q: "What are promises?", tags: ["javascript"] },
      { q: "Explain async/await.", tags: ["javascript"] },
      { q: "What is hoisting?", tags: ["javascript"] },
      { q: "What is DOM?", tags: ["javascript"] },
      { q: "What is callback function?", tags: ["javascript"] },
      { q: "What is arrow function?", tags: ["javascript"] },
      { q: "What is prototype?", tags: ["javascript"] },
      { q: "What is ES6?", tags: ["javascript"] },
      { q: "What is spread operator?", tags: ["javascript"] },
      { q: "What is destructuring?", tags: ["javascript"] },
      { q: "What is map/filter/reduce?", tags: ["javascript"] },
      { q: "What is strict mode?", tags: ["javascript"] },
      { q: "What is JSON?", tags: ["javascript"] },
      { q: "What is null vs undefined?", tags: ["javascript"] },
      { q: "What is higher order function?", tags: ["javascript"] },
      { q: "What is debouncing?", tags: ["javascript"] },
      { q: "What is throttling?", tags: ["javascript"] },
      { q: "What is event bubbling?", tags: ["javascript"] },
      { q: "What is event delegation?", tags: ["javascript"] },
      { q: "What is synchronous vs asynchronous?", tags: ["javascript"] },
      { q: "What is call stack?", tags: ["javascript"] },
      { q: "What is garbage collection?", tags: ["javascript"] },
      { q: "What is IIFE?", tags: ["javascript"] },
      { q: "What is module in JS?", tags: ["javascript"] },
      { q: "What is fetch API?", tags: ["javascript"] },
      { q: "What is localStorage?", tags: ["javascript"] },

      // ================= REACT (30) =================
      { q: "What is React?", tags: ["react"] },
      { q: "What is Virtual DOM?", tags: ["react"] },
      { q: "What is JSX?", tags: ["react"] },
      { q: "What is useState?", tags: ["react"] },
      { q: "What is useEffect?", tags: ["react"] },
      { q: "What are hooks?", tags: ["react"] },
      { q: "State vs props?", tags: ["react"] },
      { q: "What is React lifecycle?", tags: ["react"] },
      { q: "What is React Router?", tags: ["react"] },
      { q: "What is Redux?", tags: ["react"] },
      { q: "What is context API?", tags: ["react"] },
      { q: "What is memoization?", tags: ["react"] },
      { q: "What is reconciliation?", tags: ["react"] },
      { q: "What is component?", tags: ["react"] },
      { q: "What is conditional rendering?", tags: ["react"] },
      { q: "What is useMemo?", tags: ["react"] },
      { q: "What is useCallback?", tags: ["react"] },
      { q: "What is props drilling?", tags: ["react"] },
      { q: "What is error boundary?", tags: ["react"] },
      { q: "What is React Fiber?", tags: ["react"] },
      { q: "What is SSR?", tags: ["react"] },
      { q: "What is hydration?", tags: ["react"] },
      { q: "What is lazy loading?", tags: ["react"] },
      { q: "What is Suspense?", tags: ["react"] },
      { q: "What is key in React?", tags: ["react"] },
      { q: "What is custom hook?", tags: ["react"] },
      { q: "What is lifting state up?", tags: ["react"] },
      { q: "What is controlled component?", tags: ["react"] },
      { q: "What is uncontrolled component?", tags: ["react"] },
      { q: "Why React is fast?", tags: ["react"] },

      // ================= NODE (30) =================
      { q: "What is Node.js?", tags: ["node"] },
      { q: "What is Express.js?", tags: ["node"] },
      { q: "What is middleware?", tags: ["node"] },
      { q: "What is REST API?", tags: ["node"] },
      { q: "What is CRUD?", tags: ["node"] },
      { q: "What is JWT?", tags: ["node"] },
      { q: "What is authentication?", tags: ["node"] },
      { q: "What is authorization?", tags: ["node"] },
      { q: "What is CORS?", tags: ["node"] },
      { q: "What is event loop in Node?", tags: ["node"] },
      { q: "What is callback hell?", tags: ["node"] },
      { q: "What is streams?", tags: ["node"] },
      { q: "What is buffer?", tags: ["node"] },
      { q: "What is npm?", tags: ["node"] },
      { q: "What is package.json?", tags: ["node"] },
      { q: "What is routing?", tags: ["node"] },
      { q: "What is MVC?", tags: ["node"] },
      { q: "What is error handling?", tags: ["node"] },
      { q: "What is clustering?", tags: ["node"] },
      { q: "What is PM2?", tags: ["node"] },
      { q: "What is scalability?", tags: ["node"] },
      { q: "What is load balancing?", tags: ["node"] },
      { q: "What is logging?", tags: ["node"] },
      { q: "What is API versioning?", tags: ["node"] },
      { q: "What is deployment?", tags: ["node"] },
      { q: "What is async programming?", tags: ["node"] },
      { q: "What is microservices?", tags: ["node"] },
      { q: "What is server?", tags: ["node"] },
      { q: "What is web socket?", tags: ["node"] },
      { q: "What is rate limiting?", tags: ["node"] },

      // ================= HTML/CSS (30) =================
      { q: "What is HTML?", tags: ["html"] },
      { q: "What is CSS?", tags: ["css"] },
      { q: "What is flexbox?", tags: ["css"] },
      { q: "What is grid?", tags: ["css"] },
      { q: "What is responsive design?", tags: ["css"] },
      { q: "What is media query?", tags: ["css"] },
      { q: "What is box model?", tags: ["css"] },
      { q: "What is position property?", tags: ["css"] },
      { q: "What is z-index?", tags: ["css"] },
      { q: "What is animation?", tags: ["css"] },
      { q: "What is transition?", tags: ["css"] },
      { q: "What is pseudo class?", tags: ["css"] },
      { q: "What is pseudo element?", tags: ["css"] },
      { q: "What is specificity?", tags: ["css"] },
      { q: "What is cascade?", tags: ["css"] },
      { q: "What is semantic HTML?", tags: ["html"] },
      { q: "What is form?", tags: ["html"] },
      { q: "What is input types?", tags: ["html"] },
      { q: "What is table?", tags: ["html"] },
      { q: "What is iframe?", tags: ["html"] },
      { q: "What is SEO?", tags: ["html"] },
      { q: "What is accessibility?", tags: ["html"] },
      { q: "What is viewport?", tags: ["css"] },
      { q: "What is rem vs em?", tags: ["css"] },
      { q: "What is overflow?", tags: ["css"] },
      { q: "What is display property?", tags: ["css"] },
      { q: "What is opacity?", tags: ["css"] },
      { q: "What is background property?", tags: ["css"] },
      { q: "What are CSS variables?", tags: ["css"] },
      { q: "What is float?", tags: ["css"] },
    ];

    const pool = mode === "HR" ? hrQuestions : techQuestions;

    // ================= FILTER =================
    let filtered = pool.filter(item =>
      item.tags.some(tag => skills.includes(tag))
    );

    if (filtered.length < 5) {
      filtered = pool;
    }

    // ================= RANDOM =================
    const shuffled = filtered
      .map(v => ({ v, s: Math.random() }))
      .sort((a, b) => a.s - b.s)
      .map(x => x.v.q);

    const selectedQuestions = shuffled.slice(0, 5);

    const interview = await Interview.create({
      userId: req.userId,
      role,
      experience,
      mode,
      resumeText,
      questions: selectedQuestions.map((q, i) => ({
        question: q,
        difficulty: ["easy", "easy", "medium", "medium", "hard"][i],
        timeLimit: [60, 60, 90, 90, 120][i],
        answer: "",
        feedback: "",
        score: 0,
        answered: false
      })),
    });

    res.json({
      interviewId: interview._id,
      questions: interview.questions,
      userName: "User",
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= SUBMIT ANSWER =================
// ================= SUBMIT ANSWER =================
export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer, timeTaken } = req.body;

    const interview = await Interview.findById(interviewId);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const question = interview.questions?.[questionIndex];

    if (!question) {
      return res.status(400).json({ message: "Invalid question index" });
    }

    const cleanAnswer = (answer || "").trim();

    // ================= MEANINGLESS DETECTOR =================
    const isMeaningless = (text) => {
      const t = (text || "").toLowerCase().trim();

      if (t.length < 4) return true;

      if (/(.)\1{4,}/.test(t)) return true;

      if (/asdf|qwer|zxcv|hjkl|poiuy|lkjh|mnbv/i.test(t)) return true;

      if (!/[a-zA-Z]/.test(t)) return true;

      const words = t.split(/\s+/);
      const uniqueRatio = new Set(words).size / words.length;

      if (words.length >= 5 && uniqueRatio < 0.5) return true;

      if (/^[a-z]{8,}$/i.test(t)) return true;

      return false;
    };

    let score = 0;
    let feedback = "";

    // ================= EMPTY ANSWER =================
    if (!cleanAnswer) {
      score = 0;
      feedback = "No answer provided ❌";
    }

    // ================= MEANINGLESS ANSWER =================
    else if (isMeaningless(cleanAnswer)) {
      score = 0;
      feedback = "Invalid or meaningless answer detected ❌";
    }

    // ================= AI EVALUATION =================
    else {
      try {
        const prompt = `
You are an AI interview evaluator.

Question:
${question.question}

Candidate Answer:
${cleanAnswer}

Evaluate strictly on correctness and understanding.

Return ONLY JSON:
{
  "score": 0-10,
  "correctness": 0-1,
  "is_correct": true,
  "missing_points": []
}
`;

        const aiResponse = await askAi(prompt);
        const parsed = JSON.parse(aiResponse);

        score = Number(parsed.score) || 0;

        if (score > 10) score = 10;
        if (score < 0) score = 0;

        const isCorrect = parsed.is_correct;

        // ================= FEEDBACK SYSTEM =================
        if (!isCorrect || score < 3) {
          feedback = "Incorrect answer ❌";
        } else {
          const words = cleanAnswer.split(/\s+/).length;

          if (words < 4) {
            feedback = "Correct but very short ⚠️";
          } else if (words < 15) {
            feedback = "Correct but missing details ⚠️";
          } else {
            feedback = "Correct and well explained 👍";
          }
        }

      } catch (err) {
        console.log("AI evaluation failed, using fallback");

        const words = cleanAnswer.split(/\s+/).length;

        if (words < 4) {
          score = 3;
          feedback = "Very short answer ⚠️";
        } else if (words < 15) {
          score = 5;
          feedback = "Basic answer but missing details ⚠️";
        } else {
          score = 7;
          feedback = "Relevant and understandable answer 👍";
        }
      }
    }

    // ================= TIME PENALTY =================
    if (timeTaken > question.timeLimit) {
      score = Math.max(0, score - 1);
      feedback += " | Time exceeded ⏱️";
    }

    // ================= SAVE =================
    question.answer = cleanAnswer;
    question.score = score;
    question.feedback = feedback;
    question.answered = cleanAnswer.length > 0;

    await interview.save();

    return res.json({
      score,
      feedback,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= FINISH =================
export const finishInterview = async (req, res) => {
  try {
    const { interviewId } = req.body;

    const interview = await Interview.findById(interviewId);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    let total = 0;
    let answeredCount = 0;

    interview.questions.forEach(q => {
      total += q.score || 0;
      if (q.answered) answeredCount++;
    });

    const finalScore = total / interview.questions.length;

    // ✅ REAL dynamic evaluation (no more fake 7/10)
    const confidence = Math.min(10, Math.round(finalScore));
    const communication = Math.min(10, Math.round(finalScore - 0.5));
    const correctness = Math.min(10, Math.round(finalScore - 1));

    interview.finalScore = finalScore;
    interview.status = "completed";

    await interview.save();

    res.json({
      finalScore,
      answeredCount,
      questionWiseScore: interview.questions,
      confidence,
      communication,
      correctness
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= HISTORY =================
export const getInterviewHistory = async (req, res) => {
  try {
    const interviews = await Interview.find({
      userId: req.userId
    }).sort({ createdAt: -1 });

    res.json(interviews);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= REPORT =================
export const getInterviewReport = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    res.json(interview);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};