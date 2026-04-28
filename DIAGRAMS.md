# CorpConnect System Diagrams

This document contains Mermaid diagrams representing the architecture and workflows of the CorpConnect platform.

## 1. Use Case Diagram
Describes the interactions between users and the system.

```mermaid
flowchart TD
    subgraph Users
        A[Applicant]
        R[Recruiter]
    end

    subgraph "CorpConnect System"
        UC1((Browse Job Openings))
        UC2((View Job Details))
        UC3((Apply for Job))
        UC4((View Application Status))
        UC5((View Upskilling Insights))
        
        UC6((Post Job Opening))
        UC7((View Job Applications))
        UC8((View Applicant Profile))
        UC9((View Global Rankings))
        UC10((Seed Demo Data))
    end

    AI[Gemini AI API]

    A --- UC1
    A --- UC2
    A --- UC3
    A --- UC4
    A --- UC5

    R --- UC6
    R --- UC7
    R --- UC8
    R --- UC9
    R --- UC10

    UC3 -.-> AI
    UC5 -.-> AI
    UC8 -.-> AI
```

## 2. Class Diagram
Represents the data structure and relationships within the system.

```mermaid
classDiagram
    class User {
        +int id
        +string email
        +string role
    }

    class Job {
        +int id
        +int recruiter_id
        +string title
        +string location
        +string description
        +string must_have_skills
        +string good_to_have_skills
        +int min_experience
        +datetime created_at
    }

    class Application {
        +int id
        +int job_id
        +int applicant_id
        +string resume_text
        +int score_min
        +int score_max
        +string reasoning
        +string gap_analysis
        +string status
        +datetime created_at
    }

    User "1" -- "0..*" Job : posts
    User "1" -- "0..*" Application : submits
    Job "1" -- "0..*" Application : receives
```

## 3. Sequence Diagram (Application Flow)
Illustrates the step-by-step process of an applicant applying for a job.

```mermaid
sequenceDiagram
    autonumber
    actor Applicant
    participant Frontend
    participant GeminiAI as Gemini AI API
    participant Backend
    participant DB as SQLite Database

    Applicant->>Frontend: Selects Job & Uploads Resume
    Frontend->>Frontend: Extracts text from PDF
    Frontend->>GeminiAI: Sends Resume Text + Job Description
    GeminiAI-->>Frontend: Returns Analysis (Scores, Reasoning, Gaps)
    Frontend->>Backend: POST /api/applications (Data + AI Results)
    Backend->>DB: Check for duplicate application
    DB-->>Backend: No duplicate found
    Backend->>DB: INSERT INTO applications
    DB-->>Backend: Success (ID)
    Backend-->>Frontend: 200 OK (Success)
    Frontend->>Applicant: Displays Success & Upskilling Insights
```

## 4. Activity Diagram (Application Process)
Shows the flow of control for the application submission process.

```mermaid
stateDiagram-v2
    [*] --> BrowseJobs
    BrowseJobs --> ViewJobDetails: Click Job Card
    ViewJobDetails --> ApplyModal: Click Apply
    ApplyModal --> UploadResume: Select PDF/Paste Text
    UploadResume --> AIAnalysis: Trigger Analysis
    
    state AIAnalysis {
        [*] --> CallGemini
        CallGemini --> ParseJSON
        ParseJSON --> [*]
    }
    
    AIAnalysis --> SaveToDB: Analysis Success
    SaveToDB --> CheckDuplicate
    
    CheckDuplicate --> ShowError: Already Applied
    CheckDuplicate --> SuccessScreen: New Application
    
    ShowError --> ApplyModal
    SuccessScreen --> ViewAppliedSection: Click "View My Applications"
    ViewAppliedSection --> [*]
```

## 5. Component Diagram
Shows the high-level components and their interactions.

```mermaid
graph TD
    subgraph Client_Side
        UI[React UI]
        State[React State/Hooks]
        PDF[PDF Parser Utility]
    end

    subgraph Server_Side
        API[Express API]
        Auth[Auth Logic]
        DB_Logic[Database Queries]
    end

    subgraph External_Services
        Gemini[Google Gemini API]
    end

    subgraph Storage
        SQLite[(SQLite Database)]
    end

    UI --> State
    State --> PDF
    State --> Gemini
    State --> API
    API --> Auth
    API --> DB_Logic
    DB_Logic --> SQLite
```
