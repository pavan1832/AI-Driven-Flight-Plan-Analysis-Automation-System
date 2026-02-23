# AI-Driven Flight Plan Analysis & Automation System

## Project Overview
This project is an AI-enhanced aviation operations tool designed to automate flight plan analysis, detect operational anomalies, and generate executive summaries. It replaces manual spreadsheet-based analysis with a structured, data-driven approach using Large Language Models (LLMs).

The project is live at: https://flight-plan-ai--lokpavanp.replit.app/

## Core Features
- **CSV Data Ingestion**: Seamlessly upload and store flight plan datasets.
- **Automated Operational Metrics**: Computes key statistical indicators from raw flight data (fuel usage, altitudes, etc.).
- **Anomaly Detection**: Identifies operational risks, missing data, and statistical outliers (using z-score analysis).
- **AI Executive Summary**: Generates high-level narrative reports using OpenAI's latest models (GPT-5.2), providing actionable insights for flight operations teams.
- **Professional Dashboard**: A dark-mode, responsive UI built for operational clarity.

## Technology Stack
- **Frontend**: React, Vite, Tailwind CSS, Shadcn UI, Recharts (for data visualization).
- **Backend**: Node.js, Express.
- **Database**: PostgreSQL with Drizzle ORM.
- **AI Integration**: OpenAI (via Replit AI Integrations) using GPT-5.2 for natural language generation.
- **Tools**: TypeScript, Zod (for type safety and validation).

## System Architecture
1. **Data Layer**: PostgreSQL stores datasets, rows, metrics, and AI summaries.
2. **Analysis Layer**: Backend service processes CSV data, computes statistical metrics, and detects anomalies.
3. **AI Layer**: Integration with Replit AI provides LLM capabilities for synthesizing statistical outputs into human-readable summaries.
4. **UI Layer**: React-based dashboard for interactive data exploration and report viewing.

## Getting Started
1. Run `npm install` to install dependencies.
2. Run `npm run db:push` to set up the database schema.
3. Run `npm run dev` to start the application.
4. Upload a CSV file in the "Datasets" section to begin analysis.

Live Demo: https://flight-plan-ai--lokpavanp.replit.app/
