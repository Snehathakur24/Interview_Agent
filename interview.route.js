import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";

import {
  analyzeResume,
  finishInterview,
  generateQuestion,
  submitAnswer,
  getInterviewHistory
} from "../controllers/interview.controller.js";

const interviewRouter = express.Router();


// ================= RESUME =================
interviewRouter.post(
  "/resume",
  isAuth,
  upload.single("resume"),
  analyzeResume
);


// ================= START INTERVIEW =================
// 🔥 MUST HAVE AUTH OR req.userId WILL BE UNDEFINED
interviewRouter.post(
  "/generate-questions",
  isAuth,
  generateQuestion
);


// ================= ANSWERS =================
interviewRouter.post(
  "/submit-answer",
  isAuth,
  submitAnswer
);


// ================= FINISH =================
interviewRouter.post(
  "/finish",
  isAuth,
  finishInterview
);


// ================= HISTORY =================
interviewRouter.get(
  "/history",
  isAuth,
  getInterviewHistory
);


export default interviewRouter;