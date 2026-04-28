import { GoogleGenAI, Type } from "@google/genai";

export interface AnalysisResult {
  match_score: number;
  score_min: number;
  score_max: number;
  reasoning: string;
  gap_analysis: string;
  evidence: {
    type: 'project' | 'certification' | 'experience' | 'publication' | 'other';
    description: string;
    relevance: string;
  }[];
  skills_found: string[];
  additional_skills: string[];
}

export async function analyzeResume(resumeText: string, jobDescription: string): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please ensure GEMINI_API_KEY is set in your environment.");
  }
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `
    Analyze the resume against the job description. Be concise.
    Focus on "Evidence-Based Competency Mapping" and "Semantic Similarity".
    
    Job Description: ${jobDescription}
    Resume: ${resumeText}
    
    Return a JSON object with:
    - match_score (0-100)
    - score_min (0-100)
    - score_max (0-100)
    - reasoning (concise summary of alignment)
    - gap_analysis (actionable advice)
    - evidence (array of {type, description, relevance})
    - skills_found (list)
    - additional_skills (list)
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          match_score: { type: Type.INTEGER },
          score_min: { type: Type.INTEGER },
          score_max: { type: Type.INTEGER },
          reasoning: { type: Type.STRING },
          gap_analysis: { type: Type.STRING },
          evidence: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ["project", "certification", "experience", "publication", "other"] },
                description: { type: Type.STRING },
                relevance: { type: Type.STRING },
              },
              required: ["type", "description", "relevance"],
            },
          },
          skills_found: { type: Type.ARRAY, items: { type: Type.STRING } },
          additional_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["match_score", "score_min", "score_max", "reasoning", "gap_analysis", "evidence", "skills_found", "additional_skills"],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) return {} as AnalysisResult;
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse AI response:", e);
    return {} as AnalysisResult;
  }
}

export async function getJobInsights(jobTitle: string, jobDescription: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please ensure GEMINI_API_KEY is set in your environment.");
  }
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `
    As an AI Career Consultant, help an applicant understand what is most important for this job opening.
    Provide a concise summary in Markdown format including:
    1. Key Priorities: What are the top 3 things the recruiter is likely looking for based on the JD?
    2. Success Profile: What kind of projects or "proof of skill" would make a candidate stand out?
    3. Interview Tip: One specific technical area they should be prepared to discuss deeply.
    
    Job Title: ${jobTitle}
    Job Description: ${jobDescription}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
  });

  return response.text || "Unable to generate insights at this time.";
}

export async function generateEmailDraft(
  candidateName: string, 
  jobTitle: string, 
  analysisResult: AnalysisResult, 
  tone: 'professional' | 'friendly' | 'enthusiastic' = 'professional'
): Promise<{ subject: string; body: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please ensure GEMINI_API_KEY is set in your environment.");
  }
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `
    Write a ${tone} email to a candidate named ${candidateName} who applied for the ${jobTitle} position.
    
    AI Analysis Summary:
    - Match Score: ${analysisResult.match_score}%
    - Strengths (Evidence): ${analysisResult.reasoning}
    - Gaps: ${analysisResult.gap_analysis}
    
    The email should:
    1. Acknowledge their application.
    2. Mention specific strengths found in their profile based on the AI reasoning.
    3. (Optional) Gently mention areas for growth if relevant to the next steps.
    4. Invite them to a next step (e.g., interview, technical assessment).
    
    Return the result as a JSON object with 'subject' and 'body' fields.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          body: { type: Type.STRING }
        },
        required: ["subject", "body"]
      }
    }
  });

  const text = response.text?.trim();
  if (!text) return { subject: "", body: "" };
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse AI response:", e);
    return { subject: "", body: "" };
  }
}
