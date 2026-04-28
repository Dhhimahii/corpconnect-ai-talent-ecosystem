import pg from "pg";
const { Pool } = pg;
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// DB
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE,
      role TEXT CHECK(role IN ('applicant', 'recruiter'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id SERIAL PRIMARY KEY,
      recruiter_id INTEGER REFERENCES users(id),
      title TEXT,
      location TEXT,
      description TEXT,
      must_have_skills TEXT,
      good_to_have_skills TEXT,
      min_experience INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      id SERIAL PRIMARY KEY,
      job_id INTEGER REFERENCES jobs(id),
      applicant_id INTEGER REFERENCES users(id),
      resume_text TEXT,
      match_score INTEGER,
      score_min INTEGER,
      score_max INTEGER,
      reasoning TEXT,
      gap_analysis TEXT,
      evidence TEXT,
      status TEXT DEFAULT 'Applied',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scheduled_emails (
      id SERIAL PRIMARY KEY,
      application_id INTEGER REFERENCES applications(id),
      recruiter_id INTEGER REFERENCES users(id),
      subject TEXT,
      body TEXT,
      scheduled_at TIMESTAMP,
      sent INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function startServer() {
  await initDb();

  const app = express();
  app.use(express.json());

  // HEALTH
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // LOGIN
  app.post("/api/auth/login", async (req, res) => {
    const { email, role } = req.body;

    try {
      let { rows } = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
      let user = rows[0];

      if (!user) {
        const r = await pool.query("INSERT INTO users (email, role) VALUES ($1,$2) RETURNING *", [email, role]);
        user = r.rows[0];
      } else if (user.role !== role) {
        // Allow role switching for demo purposes
        const r = await pool.query("UPDATE users SET role = $1 WHERE id = $2 RETURNING *", [role, user.id]);
        user = r.rows[0];
      }

      res.json(user);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // JOBS
  app.get("/api/jobs", async (req, res) => {
    try {
      const { rows } = await pool.query("SELECT * FROM jobs ORDER BY created_at DESC");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/jobs/recruiter/:id", async (req, res) => {
    try {
      const { rows } = await pool.query("SELECT * FROM jobs WHERE recruiter_id = $1 ORDER BY created_at DESC", [req.params.id]);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/jobs", async (req, res) => {
    const { recruiter_id, title, location, description, must_have_skills, good_to_have_skills, min_experience } = req.body;

    try {
      const { rows } = await pool.query(`
        INSERT INTO jobs (recruiter_id, title, location, description, must_have_skills, good_to_have_skills, min_experience)
        VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id
      `, [recruiter_id, title, location, description, must_have_skills, good_to_have_skills, min_experience]);

      res.json({ id: rows[0].id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // APPLY
  app.post("/api/applications", async (req, res) => {
    const { job_id, applicant_id, resume_text, match_score, score_min, score_max, reasoning, gap_analysis, evidence } = req.body;

    try {
      const { rows } = await pool.query(`
        INSERT INTO applications (job_id, applicant_id, resume_text, match_score, score_min, score_max, reasoning, gap_analysis, evidence)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id
      `, [job_id, applicant_id, resume_text, match_score, score_min, score_max, reasoning, gap_analysis, typeof evidence === 'string' ? evidence : JSON.stringify(evidence)]);

      res.json({ id: rows[0].id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/applications/applicant/:id", async (req, res) => {
    try {
      const { rows } = await pool.query(`
        SELECT a.*, j.title as job_title, j.description as job_description
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        WHERE a.applicant_id = $1
        ORDER BY a.created_at DESC
      `, [req.params.id]);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/applications/job/:id", async (req, res) => {
    try {
      const { rows } = await pool.query(`
        SELECT a.*, u.email as applicant_email
        FROM applications a
        JOIN users u ON a.applicant_id = u.id
        WHERE a.job_id = $1
        ORDER BY a.match_score DESC
      `, [req.params.id]);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/applications/recruiter/:id", async (req, res) => {
    try {
      const { rows } = await pool.query(`
        SELECT a.*, u.email as applicant_email, j.title as job_title
        FROM applications a
        JOIN users u ON a.applicant_id = u.id
        JOIN jobs j ON a.job_id = j.id
        WHERE j.recruiter_id = $1
        ORDER BY a.match_score DESC
      `, [req.params.id]);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch("/api/applications/:id/status", async (req, res) => {
    const { status } = req.body;
    try {
      await pool.query("UPDATE applications SET status = $1 WHERE id = $2", [status, req.params.id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // EMAILS
  app.post("/api/emails/schedule", async (req, res) => {
    const { application_id, recruiter_id, subject, body, scheduled_at } = req.body;
    try {
      const { rows } = await pool.query(`
        INSERT INTO scheduled_emails (application_id, recruiter_id, subject, body, scheduled_at)
        VALUES ($1, $2, $3, $4, $5) RETURNING id
      `, [application_id, recruiter_id, subject, body, scheduled_at]);
      res.json({ id: rows[0].id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/emails/application/:id", async (req, res) => {
    try {
      const { rows } = await pool.query("SELECT * FROM scheduled_emails WHERE application_id = $1 ORDER BY created_at DESC", [req.params.id]);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // SEED & RESET
  app.post("/api/seed", async (req, res) => {
    const { recruiter_id } = req.body;
    
    try {
      // Seed 1: AI Engineer
      const job1 = await pool.query(`
        INSERT INTO jobs (recruiter_id, title, location, description, must_have_skills, good_to_have_skills, min_experience)
        VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
      `, [recruiter_id, 
        "Senior AI Engineer", 
        "San Francisco, CA (Remote)",
        "We are looking for an AI expert with deep knowledge in LLMs and Semantic Analysis. You will be responsible for building scalable RAG pipelines and fine-tuning models for specific domain tasks.", 
        "Python, PyTorch, LLMs, Vector Databases", 
        "Docker, AWS, Kubernetes, LangChain", 
        5
      ]);
      
      // Seed 2: Data Analyst
      const job2 = await pool.query(`
        INSERT INTO jobs (recruiter_id, title, location, description, must_have_skills, good_to_have_skills, min_experience)
        VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
      `, [recruiter_id, 
        "Senior Data Analyst", 
        "New York, NY (Hybrid)",
        "Join our analytics team to drive data-informed decisions. You will work with large datasets to uncover trends, build dashboards, and provide actionable insights to stakeholders.", 
        "SQL, Tableau, Python, Statistics", 
        "R, Snowflake, dbt, Machine Learning", 
        4
      ]);

      const applicants = [
        { 
          email: "alice@example.com", 
          match_score: 88,
          score_min: 85, 
          score_max: 92, 
          reasoning: "Strong background in NLP and semantic similarity projects. Expert in Python and PyTorch.", 
          gap_analysis: "Lacks direct experience with Vector Databases but has strong SQL knowledge.",
          evidence: JSON.stringify([
            { type: 'project', description: 'Built a RAG-based document Q&A system using LangChain and Pinecone.', relevance: 'Directly applies to the RAG pipeline requirement.' },
            { type: 'certification', description: 'DeepLearning.AI NLP Specialization', relevance: 'Demonstrates theoretical foundation in NLP.' }
          ]),
          resume_text: "ALICE SMITH\nAI Researcher & Engineer\n\nEXPERIENCE:\n- 5 years at TechCorp building NLP models.\n- Specialized in Transformer architectures and fine-tuning LLMs.\n- Published 3 papers on Semantic Similarity.\n\nSKILLS:\n- Python, PyTorch, TensorFlow, NLP, LLMs, SQL."
        },
        { 
          email: "bob@example.com", 
          match_score: 74,
          score_min: 70, 
          score_max: 78, 
          reasoning: "Good Python skills but limited experience with LLMs. Strong in general Data Science.", 
          gap_analysis: "Needs to build more projects focused on large language models and RAG.",
          evidence: JSON.stringify([
            { type: 'experience', description: '3 years as a Data Analyst at FinTech Inc.', relevance: 'Solid foundation in data processing and SQL.' }
          ]),
          resume_text: "BOB JOHNSON\nData Scientist\n\nEXPERIENCE:\n- 3 years as a Data Analyst.\n- Worked on predictive modeling and data visualization.\n- Familiar with Python and Scikit-learn.\n\nSKILLS:\n- Python, SQL, Tableau, Statistics, Machine Learning."
        }
      ];

      for (const app of applicants) {
        let { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [app.email]);
        let user = rows[0];
        if (!user) {
          const insertUser = await pool.query("INSERT INTO users (email, role) VALUES ($1, $2) RETURNING id", [app.email, 'applicant']);
          user = { id: insertUser.rows[0].id };
        }
        await pool.query(`
          INSERT INTO applications (job_id, applicant_id, resume_text, match_score, score_min, score_max, reasoning, gap_analysis, evidence)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [job1.rows[0].id, user.id, app.resume_text, app.match_score, app.score_min, app.score_max, app.reasoning, app.gap_analysis, app.evidence]);
      }

      res.json({ status: "success", jobIds: [job1.rows[0].id, job2.rows[0].id] });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/reset", async (req, res) => {
    try {
      await pool.query("DELETE FROM scheduled_emails");
      await pool.query("DELETE FROM applications");
      await pool.query("DELETE FROM jobs");
      await pool.query("DELETE FROM users");
      res.json({ status: "success" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // VITE
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(3000, "0.0.0.0", () => {
    console.log("Server running on http://localhost:3000");
  });
}

startServer();