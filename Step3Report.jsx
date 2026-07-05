import React from 'react'
import { FaArrowLeft } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { motion } from "motion/react"
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

function Step3Report({ report }) {

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading Report...</p>
      </div>
    );
  }

  const navigate = useNavigate()

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report;

  const questionScoreData = questionWiseScore.map((score, index) => ({
    name: `Q${index + 1}`,
    score: score.score || 0
  }))

  const skills = [
    { label: "Confidence", value: confidence },
    { label: "Communication", value: communication },
    { label: "Correctness", value: correctness },
  ];

  let performanceText = "";
  let shortTagline = "";

  if (finalScore >= 8) {
    performanceText = "Ready for job opportunities.";
    shortTagline = "Excellent clarity and structured responses.";
  } else if (finalScore >= 5) {
    performanceText = "Needs minor improvement before interviews.";
    shortTagline = "Good foundation, refine articulation.";
  } else {
    performanceText = "Significant improvement required.";
    shortTagline = "Work on clarity and confidence.";
  }

  const score = finalScore;
  const percentage = (score / 10) * 100;

  const downloadPDF = () => {

  const doc = new jsPDF("p", "mm", "a4");

  // TITLE
  doc.setFontSize(22);
  doc.text("AI Interview Report", 60, 20);

  // SUMMARY
  doc.setFontSize(14);

  doc.text(`Final Score: ${finalScore}/10`, 20, 40);

  doc.text(`Confidence: ${confidence}/10`, 20, 50);

  doc.text(`Communication: ${communication}/10`, 20, 60);

  doc.text(`Correctness: ${correctness}/10`, 20, 70);

  // TABLE
  autoTable(doc, {
    startY: 90,

    head: [[
      "#",
      "Question",
      "Answer",
      "Score",
      "Feedback"
    ]],

    body: questionWiseScore.map((q, i) => [
      i + 1,
      q.question || "N/A",
      q.answer || "No answer",
      `${q.score}/10`,
      q.feedback || "No feedback",
    ]),
  });

  doc.save("AI_Interview_Report.pdf");
};

  return (
    <div className='min-h-screen bg-linear-to-br from-gray-50 to-green-50 px-4 sm:px-6 lg:px-10 py-8'>

      {/* HEADER */}
      <div className='mb-8 flex justify-between items-center'>
        <div className='flex items-center gap-4'>
          <button
            onClick={() => navigate("/history")}
            className='p-3 rounded-full bg-white shadow'
          >
            <FaArrowLeft />
          </button>

          <div>
            <h1 className='text-2xl font-bold'>Interview Analytics</h1>
            <p className='text-gray-500'>AI-powered insights</p>
          </div>
        </div>

        <button
          onClick={downloadPDF}
          className='bg-emerald-600 text-white px-6 py-3 rounded-xl'
        >
          Download PDF
        </button>
      </div>

      {/* TOP SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* SCORE CARD */}
        <motion.div className="bg-white rounded-3xl shadow-lg p-8 text-center">
          <h3 className="text-gray-500 mb-4">Overall Score</h3>

          <div className='w-24 h-24 mx-auto'>
            <CircularProgressbar
              value={percentage}
              text={`${score}/10`}
              styles={buildStyles({
                pathColor: "#10b981",
                textColor: "#111",
                trailColor: "#e5e7eb",
              })}
            />
          </div>

          <p className="mt-4 font-semibold">{performanceText}</p>
          <p className="text-gray-500 text-sm">{shortTagline}</p>
        </motion.div>

        {/* SKILLS */}
        <motion.div className="lg:col-span-2 bg-white rounded-3xl shadow-lg p-8">
          <h3 className="text-lg font-semibold mb-6">Skill Evaluation</h3>

          <div className='space-y-5'>
            {skills.map((s, i) => (
              <div key={i}>
                <div className='flex justify-between mb-2'>
                  <span>{s.label}</span>
                  <span className='text-green-600 font-bold'>{s.value}</span>
                </div>

                <div className='bg-gray-200 h-2 rounded-full'>
                  <div
                    className='bg-green-500 h-full rounded-full'
                    style={{ width: `${s.value * 10}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* CHART */}
      <motion.div className='bg-white rounded-3xl shadow-lg p-8 mb-6'>
        <h3 className="text-lg font-semibold mb-6">Performance Trend</h3>

        <div className='h-72'>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={questionScoreData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 10]} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#22c55e"
                fill="#bbf7d0"
                strokeWidth={3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* QUESTION BREAKDOWN */}
      <motion.div className='bg-white rounded-3xl shadow-lg p-8'>
        <h3 className="text-lg font-semibold mb-6">Question Breakdown</h3>

        <div className='space-y-6'>
          {questionWiseScore.map((q, i) => (
            <div key={i} className='bg-gray-50 p-5 rounded-2xl border'>

              <div className='flex justify-between mb-3'>
                <div>
                  <p className='text-xs text-gray-400'>Question {i + 1}</p>
                  <p className='font-semibold'>{q.question}</p>
                </div>

                <span className='bg-green-100 text-green-600 px-3 py-1 rounded-full'>
                  {q.score}/10
                </span>
              </div>

              <p className='text-sm text-gray-600'>
                {q.feedback || "No feedback available"}
              </p>

            </div>
          ))}
        </div>
      </motion.div>

    </div>
  )
}

export default Step3Report