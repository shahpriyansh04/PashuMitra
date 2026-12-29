# PashuMitra

A health and biosecurity platform for pig and poultry farms. Farmers log what they see, and PashuMitra turns it into early warnings, advice and a path to a vet.

**Winner, Smart India Hackathon 2025** (Ministry of Fisheries, Animal Husbandry and Dairying, Government of India).

`React` `TypeScript` `React Native` `Expo` `Tailwind CSS` `Node.js` `Express` `MongoDB` `Socket.IO` `FastAPI` `Flask` `LangChain` `Chroma` `GPT-4o mini` `Gemini` `TensorFlow` `YOLOv8` `OpenCV` `Twilio` `100ms`

![PashuMitra dashboard](docs/screenshots/dashboard.webp)

[Demo](#demo) · [What we built](#what-we-built) · [Tech stack and why](#tech-stack-and-why) · [Decisions](#decisions-worth-explaining) · [Limits](#limits) · [Run it](#run-the-main-parts) · [Team](#team)

## Demo

[![PashuMitra demo, looping preview](docs/demo/preview.webp)](docs/demo/pashumitra-demo.mp4)

[Watch the full demo](docs/demo/pashumitra-demo.mp4) (4 min 9 s, 1440p, no sound). Recorded without API keys: the logs, disease scoring, nearby alerts, scheme matching, vet chat and guide search are real. Weather, the AI vet and the photo result are simulated and labelled. The farm is fictional.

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

Fourteen kinds of daily record, such as visitors, feed, deaths and disinfection. They can be typed, spoken or read from handwritten notes. Fixed rules rate how good each entry is for biosecurity and add up to the compliance score.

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
| **LangChain, Chroma, MiniLM** | Search in the guides | The embeddings run on an ordinary CPU, and the index is a local folder instead of a paid service. On small servers a keyword search replaces them |
| **OpenAI, Gemini** | Routing, answers, reading notes | Small, fast models are enough, because rules and documents supply the facts. Built with GPT-4o mini and Gemini 2.5 Flash; both are retired or about to be, so the model names are settings now |
| **EfficientNetB3** | Photo diagnosis | Starts from ImageNet training, which helps when labelled farm photos are scarce |
| **YOLOv8, Deep SORT** | Camera monitoring | YOLO finds animals in one frame. Deep SORT gives each an identity across frames, which "has not moved" depends on |
| **Twilio, Vapi, 100ms, HeyGen** | Messages, calls, video, avatar | Telephony and video are hard to build and weren't the problem we set out to solve |

## Decisions worth explaining

- **Rules diagnose, the model only translates.** A language model can sound certain and be wrong. Here Gemini turns free text, including Hindi written in English letters, into medical terms, and fixed rules do the scoring. A vet can check every step. If Gemini is unavailable, a keyword list takes over and the page says so.
- **Answers show their source.** Advice about disease should be checkable, so guide answers carry the file and page.
- **Voice first.** Typing a long form in a shed is slow, so logs can be spoken.
- **Huddling must last.** One frame of animals standing close means little. The alert needs 15 frames in a row.

## Limits

- The disease weights were set by hand and haven't been tested against confirmed cases. This doesn't replace a vet.
- Huddling and movement are measured in pixels, so thresholds need adjusting for each camera.
- The chicken detector was checked on very few images, so its score is only a first sign.
- The trained photo and camera models aren't in this repository. Photos get a sample result that is marked as one, and the camera page shows our detector's saved run on a recorded clip.
- The disease forecast is read live from ICAR-NIVEDI. When that site can't be reached, saved copies exist only for Maharashtra (November, December), Kerala and Punjab (December).
- The community feed is a sample: posts are not sent to anyone.
- HeyGen retired the streaming API behind the talking AI vet in March 2026. Without a working HeyGen session the consultation runs as text and browser voice.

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

You need Node 20+, Python 3.12 and MongoDB. Each folder has a `.env.example`: copy it to `.env`. Only the API needs values to start: `CONNECTION_STRING` and `JWTSECRET`.

| Part | Folder | Start | Port |
|---|---|---|---|
| API | `node-backend` | `npm install && npm run seed && npm start` | 3000 |
| AI service | `python-backend/ai-agents` | `pip install -r requirements.txt && python main.py` | 8000 |
| Expert system | `python-backend/vedica-python` | `pip install -r requirements.txt && python app.py` | 5001 |
| Photo check | `python-backend/fastapi-ml` | `pip install -r requirements.txt && python api.py` | 8001 |
| Web app | `web-frontend` | `npm install && npm run dev` | 5173 |

`npm run seed` adds a fictional farm with two weeks of logs. Sign in with phone `9000000001` and password `demo1234`. Don't run it against a real database.

**Search by meaning.** `requirements-embeddings.txt` adds Chroma and MiniLM to the AI service. It needs about 1 GB of memory.

**Your own photo models.** Install `requirements-models.txt` and set `PIG_WEIGHTS` and `CHICKEN_WEIGHTS`.

## Keys and demo mode

Everything runs without keys. For real AI answers, open **Settings** in the account menu and paste your own keys, or set them on the server.

- The order is: your key from Settings, then the server's key, then demo mode.
- Your keys stay in your browser. They are sent with each request that needs them, and the server doesn't store or log them.
- Demo results are marked in the app. A rejected key shows an error, never a demo result.

| Without a key | You still get |
|---|---|
| Gemini | Real disease scores. Voice logs are read with keyword rules; the handwritten note is a sample |
| OpenAI | Matching sentences from the guides with their page, and a standard vaccine plan |
| WeatherAPI, OpenWeather | Sample weather for the season |
| Twilio, Vapi | The sign-up code on screen, and a sample of the phone call |
| 100ms, HeyGen | Your own camera with no vet, and an AI vet by text and browser voice |
| Google Maps | OpenStreetMap |

## Deploy

**Backends on Render.** `render.yaml` describes the four services. Each uses less than 200 MB, so the free plan is enough. Free services sleep after 15 minutes, and the next visit waits up to a minute. No disk is needed. You also need a MongoDB database, for example a free Atlas cluster.

**Web app on Vercel.** Set the root directory to `web-frontend` and add `VITE_API_URL`, `VITE_AI_AGENTS_URL` and `VITE_ML_API_URL`. Then put the Vercel address in `CORS_ORIGINS` of every backend.

**Before you open it to real farmers**

- Set up Twilio, or leave `ALLOW_DEMO_OTP` off. With it on, anyone can register any phone number.
- `GET /farmer/get-by-id/:id` and the phone agent's `/vapi/lookup-by-phone` and `/vapi/create-log` work without a login. Protect them first.

## Team

[kushkapadia](https://github.com/kushkapadia), [siro844](https://github.com/siro844), [Yugtgupta](https://github.com/Yugtgupta), [DivamSanghvi](https://github.com/DivamSanghvi), [shahpriyansh04](https://github.com/shahpriyansh04) and [vedicamrudul](https://github.com/vedicamrudul).
