# KhetRakshak AI 🌾🛡️

**Autonomous Multi-Agent Agricultural Risk & Loss-Recovery Orchestrator**

KhetRakshak AI helps smallholder farmers, Farmer Producer Organisations (FPOs), and agricultural cooperatives detect impending crop, weather, and market threats early, evaluate cost-vs-benefit interventions, and coordinate farmer-approved recovery logistics before preventable financial losses occur.

---

## 🎯 The Problem

Smallholder farmers face interconnected agricultural risks—unpredictable weather, fast-spreading pest outbreaks, and sudden wholesale (*mandi*) price drops. Existing agricultural apps offer isolated alerts or passive recommendations, leaving farmers to coordinate treatments, storage, transport, and buyers on their own. By the time a viable response is arranged, preventable crop and income losses have already happened.

---

## 💡 The Solution: 4-Agent Orchestration Pipeline

Rather than sending passive notifications, **KhetRakshak AI** runs a coordinated four-agent pipeline with a **human-in-the-loop farmer approval gate**:

1. **Risk Agent (`Threat Radar`)**
   * Evaluates real-time weather anomalies, pest pressure, market price trajectories, and custom farmer-reported field issues.
   * Outputs a structured risk score (`0–100%`), projected yield/revenue loss (`₹`), and clear agronomic reasoning.
2. **Decision Agent (`ROI Evaluator`)**
   * Compares practical interventions (e.g., targeted bio-pesticide spot-spray, emergency drainage/mulching, or early harvest with cold-storage buffering) against taking no action.
   * Calculates intervention cost, expected saved value, net economic benefit (`₹`), and ROI multiplier.
3. **Recovery Agent (`Action & Farmer Approval Hub`)**
   * Matches the farm with regional cold-storage facilities, transport fleets, and direct institutional/FPO buyers.
   * Holds execution in `PENDING FARMER APPROVAL` (with plain-language summaries in **English** and **Hindi**) so resources are only dispatched after explicit farmer consent.
4. **Verification Agent (`Impact Ledger`)**
   * Tracks actual post-intervention costs and realized revenue saved against initial projections.
   * Maintains a locally validated effectiveness record to improve future economic estimates.

---

## ✨ Key Features

* **One-Glance Farmer Dashboard:** Clean, low-clutter agritech interface designed so farmers can grasp risk exposure, action cost, and net money protected within seconds.
* **Custom Risk Analysis:** Farmers can analyze any real-world farm disruption—beyond preset scenarios—tailored to their specific crop and cultivated acreage.
* **Farmer Authentication & Crop Profile:** Dedicated sign-in/registration flow and farm profile editor where farmers update their primary/secondary crops, acreage, expected yield, and baseline selling prices.
* **Bilingual Approval Summary:** Instant toggle between English and simple Hindi before approving or declining a recovery plan.
* **Dual Architecture Support:** Works both as an interactive React/TypeScript web app powered by **Gemini** and as a deterministic Python multi-agent backend.

---

## 🏗️ Project Structure

### Web Application (React + TypeScript + Gemini)
```text
├── src/
│   ├── components/       # Sidebar, Risk Meter, ROI Cards, Approval Hub, Charts
│   ├── pages/            # Login/Register, Home Summary, 4 Agent Pages, Farmer Profile
│   ├── services/         # Gemini API integration & state persistence
│   └── types/            # Shared TypeScript interfaces for FarmContext & Agent outputs
├── .env.example          # Environment variable template (GEMINI_API_KEY)
└── package.json
