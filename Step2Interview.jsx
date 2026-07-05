import React, { useState, useRef, useEffect } from 'react'
import maleVideo from "../assets/videos/male-ai.mp4"
import femaleVideo from "../assets/videos/female-ai.mp4"
import Timer from './Timer'
import { motion } from "motion/react"
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import axios from "axios"
import { ServerUrl } from '../App'
import { BsArrowRight } from 'react-icons/bs'

function Step2Interview({ interviewData, onFinish }) {

  if (!interviewData?.questions?.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">No interview data found</p>
      </div>
    )
  }

  const { interviewId, questions, userName } = interviewData;

  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");

  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);

  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");

  const recognitionRef = useRef(null);
  const videoRef = useRef(null);

  const currentQuestion = questions[currentIndex];

  /* ---------------- RESET SUBMIT STATE ON QUESTION CHANGE ---------------- */
  useEffect(() => {
    setIsSubmitting(false);
  }, [currentIndex]);

  /* ---------------- VOICE SETUP ---------------- */
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;

      const femaleVoice =
        voices.find(v =>
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha")
        );

      setSelectedVoice(femaleVoice || voices[0]);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  /* ---------------- SPEAK ---------------- */
  const speakText = (text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !selectedVoice) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = selectedVoice;

      utterance.onstart = () => {
        setIsAIPlaying(true);
        stopMic();
        videoRef.current?.play();
      };

      utterance.onend = () => {
        setIsAIPlaying(false);
        videoRef.current?.pause();
        videoRef.current.currentTime = 0;

        if (isMicOn) startMic();

        setSubtitle("");
        resolve();
      };

      setSubtitle(text);
      window.speechSynthesis.speak(utterance);
    });
  };

  /* ---------------- INTRO ONLY ONCE ---------------- */
  useEffect(() => {
    if (!selectedVoice) return;

    const runIntro = async () => {
      if (!isIntroPhase) return;

      await speakText(`Hi ${userName}, it's great to meet you today.`);
      await speakText("Let's begin your interview.");

      setIsIntroPhase(false);

      if (currentQuestion) {
        await speakText(currentQuestion.question);
        if (isMicOn) startMic();
      }
    };

    runIntro();
  }, [selectedVoice]);

  /* ---------------- QUESTION CHANGE ---------------- */
  useEffect(() => {
    if (isIntroPhase) return;
    if (!currentQuestion) return;

    setAnswer("");
    setFeedback("");
    setTimeLeft(currentQuestion.timeLimit || 60);

    speakText(currentQuestion.question);

  }, [currentIndex]);

  /* ---------------- TIMER ---------------- */
  useEffect(() => {
    if (isIntroPhase || feedback) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isIntroPhase, feedback]);

  /* ---------------- MIC ---------------- */
  useEffect(() => {
    if (!("webkitSpeechRecognition" in window)) return;

    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;

      setAnswer(prev => prev + " " + transcript);
    };

    recognitionRef.current = recognition;
  }, []);

  const startMic = () => {
    try { recognitionRef.current?.start(); } catch {}
  };

  const stopMic = () => {
    recognitionRef.current?.stop();
  };

  const toggleMic = () => {
    isMicOn ? stopMic() : startMic();
    setIsMicOn(!isMicOn);
  };

  /* ---------------- SUBMIT (FIXED) ---------------- */
  const submitAnswer = async () => {
    if (isSubmitting || feedback) return;

    setIsSubmitting(true);
    stopMic();

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/submit-answer",
        {
          interviewId,
          questionIndex: currentIndex,
          answer,
          timeTaken: (currentQuestion?.timeLimit || 60) - timeLeft,
        },
        { withCredentials: true }
      );

      setFeedback(result.data.feedback);
      await speakText(result.data.feedback);

    } catch (error) {
      console.log(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---------------- NEXT ---------------- */
  const handleNext = async () => {
    if (currentIndex + 1 >= questions.length) {
      finishInterview();
      return;
    }

    setCurrentIndex(prev => prev + 1);
  };

  /* ---------------- FINISH ---------------- */
  const finishInterview = async () => {
    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/finish",
        { interviewId },
        { withCredentials: true }
      );

      onFinish(result.data);
    } catch (error) {
      console.log(error);
    }
  };

  /* ---------------- AUTO SUBMIT ON TIMEOUT ---------------- */
  useEffect(() => {
    if (!isIntroPhase && timeLeft === 0 && !feedback) {
      submitAnswer();
    }
  }, [timeLeft]);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  /* ================= UI ================= */
  return (
    <div className="min-h-screen flex bg-gray-100">

      {/* LEFT */}
      <div className="w-1/3 bg-black flex flex-col items-center justify-center p-6">

        <video
          src={videoSource}
          ref={videoRef}
          muted
          className="rounded-2xl w-full shadow-lg"
        />

        {subtitle && (
          <p className="text-white mt-4 text-center text-sm opacity-90">
            {subtitle}
          </p>
        )}

        <div className="mt-5 bg-white/10 backdrop-blur p-3 rounded-xl">
          <Timer
            timeLeft={timeLeft}
            totalTime={currentQuestion?.timeLimit}
          />
        </div>

      </div>

      {/* RIGHT */}
      <div className="flex-1 p-10 flex flex-col">

        <div className="mb-6">
          <h2 className="text-3xl font-bold text-emerald-600">
            AI Interview Session
          </h2>

          {!isIntroPhase && (
            <p className="text-gray-500 mt-2">
              Question {currentIndex + 1} / {questions.length}
            </p>
          )}
        </div>

        {!isIntroPhase && (
          <div className="bg-white rounded-2xl shadow-md p-5 mb-6 border">
            <h3 className="text-lg font-semibold text-gray-800">
              {currentQuestion?.question}
            </h3>
          </div>
        )}

        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className="w-full flex-1 p-5 border rounded-2xl text-lg shadow-sm focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
        />

        {feedback && (
          <div className="mt-5 bg-green-50 border border-green-200 p-4 rounded-xl">
            <p className="text-green-700 font-medium">AI Feedback</p>
            <p className="text-gray-700 mt-2">{feedback}</p>
          </div>
        )}

        <div className="flex gap-4 mt-6 items-center">

          <button
            onClick={toggleMic}
            className="p-3 bg-white shadow rounded-full"
          >
            {isMicOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
          </button>

          {!feedback ? (
            <button
              onClick={submitAnswer}
              disabled={isSubmitting}
              className="px-6 py-3 bg-emerald-600 text-white rounded-xl disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="px-6 py-3 bg-black text-white rounded-xl"
            >
              Next →
            </button>
          )}

        </div>

      </div>
    </div>
  );
}

export default Step2Interview