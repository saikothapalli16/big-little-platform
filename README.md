# Big/Little Platform

A full-stack platform for managing **Big/Little programs, organization challenges, events, submissions, and live family competition**.

The platform gives organization members a central place to view their family, participate in challenges and events, submit proof of completion, and track progress. Organization administrators can create and manage activities, review submissions, and oversee the program.

## Features

### Members

* Sign in through Supabase Authentication
* View organizations they belong to
* View organization events and challenges
* View their assigned Big/Little family
* View family members
* Submit challenge completions with proof
* Track previous submissions and their approval status
* View completed challenges
* View organization leaderboard standings

### Organization Admins

* Create and edit challenges
* Assign point values to challenges
* Activate or deactivate challenges
* Create and edit events
* View organization families and members
* Review pending challenge submissions
* Approve or reject submissions
* Manage organization-wide Big/Little activities

## Application Flow

```text
User
 │
 ▼
Supabase Authentication
 │
 ▼
Organizations
 │
 ├── Events
 │
 ├── Challenges
 │    │
 │    └── Challenge Submission
 │          │
 │          └── Admin Review
 │
 ├── Families
 │    └── Family Members
 │
 └── Leaderboard
      └── Approved Challenge Points
```

Families compete by completing organization challenges. Members submit proof for a challenge, administrators review the submission, and approved submissions contribute toward the family's score.

## Tech Stack

### Frontend

* React
* TypeScript
* Vite
* React Router
* TanStack React Query
* Supabase JS

### Backend

* Python
* FastAPI
* SQLAlchemy
* Pydantic
* PostgreSQL
* Psycopg
* Supabase
* Uvicorn

### Infrastructure / Services

* Supabase Authentication
* Supabase Storage
* PostgreSQL database

## Architecture

The backend follows a layered architecture designed to keep API concerns, business logic, and database access separate.

```text
Frontend
   │
   │ HTTP / Bearer Token
   ▼
FastAPI Routes
   │
   ▼
Services
   │
   ▼
Repositories
   │
   ▼
SQLAlchemy Models
   │
   ▼
PostgreSQL
```

### Backend Structure

```text
backend/
└── app/
    ├── api/            # FastAPI route handlers
    ├── core/           # External service configuration
    ├── dependencies/   # FastAPI dependencies and authentication
    ├── models/         # SQLAlchemy database models
    ├── repositories/   # Database access layer
    ├── schemas/        # Pydantic request/response models
    ├── services/       # Business logic
    ├── database.py     # SQLAlchemy configuration
    └── main.py         # FastAPI application entry point
```

Routes remain thin and delegate application logic to the service layer. Services handle authorization and business rules while repositories encapsulate database queries.

### Frontend Structure

```text
frontend/
└── src/
    ├── api/          # Backend API clients
    ├── auth/         # Authentication context and protected routes
    ├── components/   # Reusable UI components
    ├── lib/          # Supabase configuration
    ├── pages/        # Application pages
    ├── App.tsx
    └── main.tsx
```

## Core Domain Model

The application centers around several related entities:

```text
Organization
 │
 ├── Members
 ├── Families
 │    └── Family Members
 │
 ├── Events
 │
 └── Challenges
       │
       └── Submissions
             │
             ├── Family
             ├── Submitter
             └── Reviewer
```

An organization contains members, families, events, and challenges.

Users can belong to families within an organization. Families complete challenges through submissions, which can be reviewed by organization administrators.

Approved submissions are used to calculate leaderboard scores.

## API

The FastAPI backend exposes organization-scoped REST endpoints.

### Organizations

```text
GET /organizations
GET /organizations/{organization_id}
GET /organizations/{organization_id}/members
```

### Families

```text
GET /organizations/{organization_id}/families
GET /organizations/{organization_id}/my-families
GET /organizations/{organization_id}/families/{family_id}
GET /organizations/{organization_id}/families/{family_id}/members
```

### Challenges

```text
GET   /organizations/{organization_id}/challenges
GET   /organizations/{organization_id}/admin/challenges
GET   /organizations/{organization_id}/challenges/{challenge_id}
GET   /organizations/{organization_id}/families/{family_id}/challenges/completed

POST  /organizations/{organization_id}/challenges

PATCH /organizations/{organization_id}/challenges/{challenge_id}
```

### Events

```text
GET   /organizations/{organization_id}/events
GET   /organizations/{organization_id}/events/{event_id}

POST  /organizations/{organization_id}/events

PATCH /organizations/{organization_id}/events/{event_id}
```

### Submissions

```text
POST /organizations/{organization_id}/families/{family_id}/challenges/{challenge_id}/submissions

GET  /organizations/{organization_id}/families/{family_id}/submissions
GET  /organizations/{organization_id}/submissions/pending

PATCH /organizations/{organization_id}/submissions/{submission_id}/status
```

### Leaderboard

```text
GET /organizations/{organization_id}/leaderboard
```

### Health Check

```text
GET /health
```

FastAPI also provides interactive API documentation while the backend is running:

```text
/docs
```

## Authentication & Authorization

Authentication is handled using **Supabase Auth**.

The frontend maintains the Supabase session and sends the user's access token with authenticated API requests.

The backend validates the token and uses the authenticated user's ID when performing organization operations.

Authorization is enforced at the service layer. Access to organization resources depends on organization membership, while administrative operations require the appropriate organization role.

This prevents clients from gaining elevated access simply by modifying frontend requests.

## Local Development

### Prerequisites

Install:

* Python
* Node.js and npm
* PostgreSQL / Supabase project

Clone the repository and move into the project directory:

```bash
git clone <repository-url>
cd big-little-platform
```

## Backend Setup

Create a Python virtual environment from the project root:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

On Windows:

```bash
.venv\Scripts\activate
```

Install backend dependencies:

```bash
pip install -r backend/requirements.txt
```

Create:

```text
backend/.env
```

with:

```env
DATABASE_URL=<postgres-connection-string>

SUPABASE_URL=<supabase-project-url>
SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>
```

Start the backend from the repository root:

```bash
uvicorn backend.app.main:app --reload
```

The API will run locally on port `8000` by default.

Test it with:

```text
http://localhost:8000/health
```

Expected response:

```json
{
  "status": "ok"
}
```

## Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create:

```text
frontend/.env
```

with:

```env
VITE_SUPABASE_URL=<supabase-project-url>
VITE_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>
VITE_API_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Vite will typically serve the application at:

```text
http://localhost:5173
```

## Running the Full Application

Run the backend:

```bash
source .venv/bin/activate
uvicorn backend.app.main:app --reload
```

Run the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Then open the Vite development URL in your browser.

## Frontend Commands

Start development server:

```bash
npm run dev
```

Create production build:

```bash
npm run build
```

Run linting:

```bash
npm run lint
```

Preview production build:

```bash
npm run preview
```

## Submission Workflow

A typical challenge flows through the system like this:

```text
Admin creates challenge
        │
        ▼
Member views challenge
        │
        ▼
Member uploads proof
        │
        ▼
Submission created
(status = pending)
        │
        ▼
Admin reviews submission
     ┌──┴───┐
     ▼      ▼
 approved  rejected
     │
     ▼
Points contribute
to family score
```

This workflow keeps scoring tied to verified challenge completion rather than trusting client-side state.

## Project Status

The project currently contains the core application workflow for:

* authentication
* organization membership
* families
* challenges
* events
* challenge submissions
* administrative review
* leaderboards

The application is actively being developed. Additional production hardening, deployment configuration, storage improvements, automated testing, and administrative tooling remain areas for continued development.

## Motivation

Big/Little programs often rely on spreadsheets, group chats, forms, and manual point tracking to coordinate events and competitions.

This project consolidates those workflows into one application while supporting multiple organizations and separating regular member functionality from administrative operations.

The goal is to provide a reusable platform that can support organization-wide Big/Little programs without requiring organizers to manually coordinate submissions, challenge verification, and leaderboard calculations.

## Author

**Sai Kothapalli**
