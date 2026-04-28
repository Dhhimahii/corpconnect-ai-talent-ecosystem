# Software Requirements Specification (SRS)
## Project: CorpConnect - AI-Driven Talent Ecosystem

**Version:** 1.0  
**Date:** February 22, 2026  
**Status:** Final

---

## 1. Introduction

### 1.1 Purpose
The purpose of this document is to provide a comprehensive overview of the CorpConnect application. CorpConnect is an AI-powered recruitment platform designed to bridge the gap between job seekers and recruiters through semantic competency mapping, automated resume analysis, and strategic upskilling insights. This document outlines the functional and non-functional requirements, system architecture, and user interface specifications.

### 1.2 Scope
CorpConnect is a full-stack web application that allows:
- **Recruiters** to post job openings, view AI-ranked applicants, and analyze candidate-job fit using semantic similarity.
- **Applicants** to browse job openings, apply with PDF or text-based resumes, and receive actionable AI-generated feedback on how to improve their profiles.
- **AI Integration** via Google Gemini to perform deep analysis of resumes against job descriptions, moving beyond simple keyword matching to true competency mapping.

### 1.3 Definitions, Acronyms, and Abbreviations
- **JD:** Job Description
- **LLM:** Large Language Model (e.g., Gemini)
- **RAG:** Retrieval-Augmented Generation
- **Semantic Similarity:** A measure of how closely the meaning of two pieces of text align, regardless of specific keywords.
- **Competency Mapping:** The process of identifying and matching specific skills and behaviors to job requirements.
- **SRS:** Software Requirements Specification

---

## 2. Overall Description

### 2.1 Product Perspective
CorpConnect operates as a standalone web ecosystem. It utilizes a modern tech stack:
- **Frontend:** React with Tailwind CSS for a responsive, "crafted" UI.
- **Backend:** Node.js with Express.
- **Database:** SQLite (Better-SQLite3) for persistent storage.
- **AI Engine:** Google Gemini API for natural language processing and analysis.

### 2.2 Product Functions
- User Authentication (Role-based: Applicant/Recruiter).
- Job Management (Create, View, Seed Demo Data).
- Application Management (Apply, Track Status).
- AI Resume Analysis (Scoring, Reasoning, Gap Analysis).
- Global Ranking System for Recruiters.
- Upskilling Roadmap for Applicants.

### 2.3 User Classes and Characteristics
- **Applicants:** Individuals looking for jobs. They value feedback and clear instructions on how to improve.
- **Recruiters:** HR professionals or hiring managers. They value efficiency, ranking accuracy, and clear proof of why a candidate matches a role.

### 2.4 Operating Environment
- **Browser:** Modern web browsers (Chrome, Firefox, Safari, Edge).
- **Network:** Requires internet connectivity for AI API calls.
- **Server:** Node.js environment.

---

## 3. System Features

### 3.1 User Authentication & Role Management
- **REQ-1:** The system shall allow users to log in using an email address.
- **REQ-2:** The system shall support two distinct roles: 'Applicant' and 'Recruiter'.
- **REQ-3:** The system shall persist user roles and sessions.

### 3.2 Recruiter Dashboard
- **REQ-4:** Recruiters shall be able to create job openings with details: Title, Location, Description, Must-Have Skills, Good-to-Have Skills, and Min Experience.
- **REQ-5:** Recruiters shall be able to view a list of all applicants for a specific job, ranked by AI confidence scores.
- **REQ-6:** Recruiters shall see "Match Proof" (AI reasoning) and "Gap Analysis" for every applicant.
- **REQ-7:** Recruiters shall be able to view the full extracted text of an applicant's resume.
- **REQ-8:** Recruiters shall have access to a "Global Ranking" view showing top candidates across all their postings.

### 3.3 Applicant Dashboard
- **REQ-9:** Applicants shall be able to browse all active job openings.
- **REQ-10:** Applicants shall be able to view detailed job descriptions, including location and specific skill requirements.
- **REQ-11:** Applicants shall be prevented from applying to the same job opening more than once.
- **REQ-12:** Applicants shall be able to apply by uploading a PDF resume or pasting resume text.
- **REQ-13:** Upon application, the system shall NOT show the match score to the applicant to prevent "score-gaming."
- **REQ-14:** Applicants shall be able to request "Upskilling Insights" for their applications, showing AI-generated advice on how to improve their projects and skills.

### 3.4 AI Analysis Engine (Gemini Integration)
- **REQ-15:** The system shall use Gemini 3 Flash to analyze resumes against JDs.
- **REQ-16:** The AI shall identify "Skills Found" and "Additional Beneficial Skills."
- **REQ-17:** The AI shall generate a confidence score range (min/max) for internal recruiter use.
- **REQ-18:** The AI shall provide a "Reasoning" summary and a "Gap Analysis" for every application.

---

## 4. External Interface Requirements

### 4.1 User Interfaces
- **Responsive Design:** Mobile-first approach using Tailwind CSS.
- **Animations:** Smooth transitions using Framer Motion (motion/react).
- **Icons:** Consistent iconography using Lucide-React.
- **Typography:** Professional font selection (Inter, etc.).

### 4.2 Software Interfaces
- **Database:** SQLite for local persistence.
- **AI API:** Google Gemini API via `@google/genai` SDK.
- **PDF Parser:** Custom utility for extracting text from PDF blobs.

---

## 5. Non-Functional Requirements

### 5.1 Performance
- AI Analysis should complete within 5-10 seconds.
- Dashboard views should load in under 1 second.

### 5.2 Security
- API keys must be handled server-side (or via secure environment variables).
- Role-based access control (RBAC) for API endpoints.

### 5.3 Reliability
- Database uses WAL mode for better concurrency.
- Graceful error handling for AI API failures.

### 5.4 Usability
- Clear feedback during long-running AI tasks (loaders).
- Intuitive navigation between "Openings" and "Applied" sections.

---

## 6. Database Schema

### 6.1 Users Table
- `id`: INTEGER PRIMARY KEY
- `email`: TEXT UNIQUE
- `role`: TEXT (applicant/recruiter)

### 6.2 Jobs Table
- `id`: INTEGER PRIMARY KEY
- `recruiter_id`: INTEGER (FK)
- `title`: TEXT
- `location`: TEXT
- `description`: TEXT
- `must_have_skills`: TEXT
- `good_to_have_skills`: TEXT
- `min_experience`: INTEGER

### 6.3 Applications Table
- `id`: INTEGER PRIMARY KEY
- `job_id`: INTEGER (FK)
- `applicant_id`: INTEGER (FK)
- `resume_text`: TEXT
- `score_min`: INTEGER
- `score_max`: INTEGER
- `reasoning`: TEXT
- `gap_analysis`: TEXT
- `status`: TEXT (Applied/Shortlisted)

---

## 8. System Architecture

### 8.1 High-Level Architecture
CorpConnect follows a classic Client-Server architecture with an integrated AI service layer:
1.  **Presentation Layer (Client):** A React Single Page Application (SPA) that handles user interactions, state management, and rendering.
2.  **Application Layer (Server):** An Express.js server that manages API routing, authentication logic, and acts as a gateway to the database and AI services.
3.  **Data Layer (Persistence):** An SQLite database for storing structured data.
4.  **AI Service Layer (External):** Google Gemini API for processing unstructured resume data and generating insights.

### 8.2 Data Flow Diagrams

#### 8.2.1 Application Submission Flow
1.  **User Action:** Applicant selects a job and uploads a PDF resume.
2.  **Client Processing:** The browser extracts raw text from the PDF using `pdf-parse` logic.
3.  **AI Request:** The client sends the extracted text and job description to the Gemini API.
4.  **AI Response:** Gemini returns a structured JSON containing scores, reasoning, and gap analysis.
5.  **Persistence:** The client sends the AI results and resume text to the CorpConnect backend.
6.  **Storage:** The backend validates the request (checking for duplicate applications) and saves the data to the SQLite database.
7.  **Feedback:** The client updates the UI to show a success message and provides upskilling insights.

#### 8.2.2 Recruiter Review Flow
1.  **User Action:** Recruiter clicks on a job opening.
2.  **API Call:** The client fetches all applications associated with that job ID.
3.  **Sorting:** The backend returns applications sorted by the `score_max` field.
4.  **Rendering:** The client displays cards for each applicant, highlighting the AI-generated "Match Proof" and "Gap Analysis".

---

## 9. Technical Implementation Details

### 9.1 Frontend State Management
The application uses React's `useState` and `useEffect` hooks for local state management. Key states include:
- `user`: Currently logged-in user object.
- `jobs`: Array of available job openings.
- `applications`: Array of applications (filtered by user role).
- `activeTab`: Controls the dashboard view (Openings, Applied, Rankings, etc.).

### 9.2 AI Prompting Logic
The `analyzeResume` service uses a "System Instruction" style prompt to ensure the model acts as a "Senior Technical Recruiter". It specifically asks for:
- **Semantic Similarity:** Understanding that "Experience with PyTorch" is semantically similar to "Deep Learning expertise".
- **Actionable Gaps:** Instead of saying "missing React", it says "The candidate has strong backend skills but lacks a portfolio project demonstrating modern frontend frameworks like React."

### 9.3 Security Considerations
- **Environment Variables:** Sensitive data like `GEMINI_API_KEY` is stored in `.env` and accessed via `process.env`.
- **Input Validation:** Backend routes validate `job_id` and `applicant_id` before database operations.
- **Duplicate Prevention:** A unique constraint or manual check in the backend prevents multiple applications from the same user to the same job.

---

## 10. Future Enhancements
- **OAuth Integration:** Moving beyond simple email login to Google/GitHub OAuth.
- **Real-time Notifications:** Using WebSockets to notify recruiters when a "High Match" candidate applies.
- **Interview Scheduling:** Integrated calendar for recruiters to schedule interviews directly from the applicant view.
- **Advanced RAG:** Using a vector database to allow recruiters to search for candidates using natural language queries (e.g., "Find me someone who knows LLMs and has worked at a startup").
