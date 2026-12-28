# PashuMitra

A health and biosecurity platform for pig and poultry farms. Farmers log what they see, and PashuMitra turns it into early warnings, advice and a path to a vet.

`React` `TypeScript` `React Native` `Expo` `Tailwind CSS` `Node.js` `Express` `MongoDB` `Socket.IO` `FastAPI` `Flask` `LangChain` `Chroma` `GPT-4o mini` `Gemini` `TensorFlow` `YOLOv8` `OpenCV` `Twilio` `100ms`

![PashuMitra dashboard](docs/screenshots/dashboard.webp)

[What we built](#what-we-built) · [Tech stack and why](#tech-stack-and-why) · [Decisions](#decisions-worth-explaining) · [Limits](#limits) · [Run it](#run-the-main-parts) · [Team](#team)

## The problem

Diseases such as African swine fever and bird flu can spread through a farm before a vet arrives. The early signs are ordinary: animals eat less, a few die, the shed gets humid. PashuMitra collects those signs in a form farmers can manage, compares them with known diseases, and says what to do next.

## What we built

```mermaid
flowchart LR
  W[Web app] --> N[Node API]
  M[Mobile app] --> N
  N --> DB[(MongoDB)]
  W --> A[AI service]
  A --> V[(Chroma: guides)]
  W --> E[Expert system]
  W --> I[Image and camera models]
  N --> T[Twilio and Vapi: messages and calls]
```

### 1. Farm logs

![Activity logs](docs/screenshots/logs.webp)

Fourteen kinds of daily record, such as visitors, feed, deaths and disinfection. They can be typed, spoken or read from handwritten notes. Gemini rates how much each entry affects biosecurity.

### 2. Expert system

It compares three days of logs with eight diseases:

| Poultry | Pigs |
|---|---|
| Avian influenza | African swine fever |
| Newcastle disease | Classical swine fever |
| Chronic respiratory disease | Foot and mouth disease |
| Coccidiosis | PRRS (blue ear disease) |

Each disease has weighted signs drawn from shed sensors, deaths and the farmer's own words. The result is the three best matches, each with its score **and the signs that led to it**.

### 3. AI assistant

![AI assistant](docs/screenshots/ai-assistant.webp)

A small model sends each question to one of three handlers: nearby disease alerts, weather, or a search of biosecurity guides. Answers from the guides name the file and page, and the web app can open the PDF with the passage highlighted.

### 4. Alerts, vaccines and schemes

- Flags disease reported within 7 km of the farm, using postcodes and straight-line distance.
- Shows which diseases are forecast for the farmer's state that month.
- Builds a four-week vaccine plan.
- Scores government schemes against the farmer's profile.

### 5. Images and cameras

- **Photos:** one model for pigs (healthy or one of nine skin conditions) and one for chickens.
- **Cameras:** finds and follows each animal, then reports huddling (three or more staying close together) and animals that stop moving.

The chicken detector reached [0.784 mAP@0.5](runs/detect/val/BoxPR_curve.png), on a very small validation set.

### 6. Reaching a vet

Video calls, a talking AI vet, and phone calls with a voice agent in English or Hindi.

## Tech stack and why

| Technology | What it does here | Why it fits |
|---|---|---|
| **React, TypeScript, Vite** | Web app for farmers and vets | The app sits behind a login, so it doesn't need server rendering. Types help six people share one codebase |
| **Expo, React Native** | Mobile app | One codebase for Android and iOS, in a language the team already used |
| **Node.js, Express** | Main API | Mostly database work and calls to other services, with the same language as the frontends |
| **MongoDB** | Farmers, logs, alerts | Each of the 14 log types has different fields, which fits documents better than one wide table |
| **FastAPI, Flask** | AI and model services | The AI libraries are in Python. Separate services keep them out of the main API |
| **LangChain, Chroma, MiniLM** | Search in the guides | The embeddings run on an ordinary CPU, and the index is a local folder instead of a paid service |
| **GPT-4o mini, Gemini** | Routing, answers, reading notes | Small, fast models are enough, because rules and documents supply the facts |
| **EfficientNetB3** | Photo diagnosis | Starts from ImageNet training, which helps when labelled farm photos are scarce |
| **YOLOv8, Deep SORT** | Camera monitoring | YOLO finds animals in one frame. Deep SORT gives each an identity across frames, which "has not moved" depends on |
| **Twilio, Vapi, 100ms, HeyGen** | Messages, calls, video, avatar | Telephony and video are hard to build and weren't the problem we set out to solve |

## Decisions worth explaining

- **Rules diagnose, the model only translates.** A language model can sound certain and be wrong. Here Gemini turns free text, including Hindi written in English letters, into medical terms, and fixed rules do the scoring. A vet can check every step. If Gemini is unavailable, a keyword list takes over.
- **Answers show their source.** Advice about disease should be checkable, so guide answers carry the file and page.
- **Voice first.** Typing a long form in a shed is slow, so logs can be spoken.
- **Huddling must last.** One frame of animals standing close means little. The alert needs 15 frames in a row.

## Limits

- The disease weights were set by hand and haven't been tested against confirmed cases. This doesn't replace a vet.
- Huddling and movement are measured in pixels, so thresholds need adjusting for each camera.
- The chicken detector was checked on very few images, so its score is only a first sign.
- The trained photo and camera models aren't in this repository.

## How it is organised

| Folder | What it is | Built with |
|---|---|---|
| [`web-frontend/`](web-frontend) | Web app for farmers | React, TypeScript, Vite |
| [`app-frontend/`](app-frontend) | Mobile app | Expo, React Native |
| [`dummy-mobile-app-yug/`](dummy-mobile-app-yug) | Mobile prototype | Expo, React Native |
| [`node-backend/`](node-backend) | Main API: farmers, vets, logs, alerts, schemes | Express, MongoDB |
| [`python-backend/ai-agents/`](python-backend/ai-agents) | Chat, alerts, vaccine roadmap, schemes | FastAPI, LangChain |
| [`python-backend/vedica-python/`](python-backend/vedica-python) | Expert system | Flask, Gemini |
| [`python-backend/fastapi-ml/`](python-backend/fastapi-ml) | Image diagnosis and camera monitoring | FastAPI, TensorFlow, YOLO |

## Run the main parts

**API.** Create `node-backend/.env` with `PORT=3000`, `CONNECTION_STRING`, `DB_NAME`, `JWTSECRET` and `GEMINI_API_KEY`. Twilio, Cloudinary, Vapi and weather features need their own keys.

```sh
cd node-backend
npm install
npm run server
```

**AI service.** Create `python-backend/ai-agents/.env` with `OPENAI_API_KEY`, `GOOGLE_API_KEY` and `OPENWEATHER_API_KEY`. It runs on port 8000.

```sh
cd python-backend/ai-agents
pip install -r requirements.txt
python main.py
```

**Web app.**

```sh
cd web-frontend
npm install
npm run dev
```

The expert system runs separately on port 5001 with `python app.py`. The trained image models are not in this repository, so image diagnosis needs your own weights.

## Team

[kushkapadia](https://github.com/kushkapadia), [siro844](https://github.com/siro844), [Yugtgupta](https://github.com/Yugtgupta), [DivamSanghvi](https://github.com/DivamSanghvi), [shahpriyansh04](https://github.com/shahpriyansh04) and [vedicamrudul](https://github.com/vedicamrudul).
