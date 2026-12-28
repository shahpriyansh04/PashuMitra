# PashuMitra

A health and biosecurity platform for pig and poultry farms. Farmers log what they see, and PashuMitra turns it into early warnings, advice and a path to a vet.

## What it does

- **Farm logs:** daily records with voice input, filters and search.
- **Disease alerts:** warns about reported disease near the farm and forecasts risk from regional data and weather.
- **Expert system:** compares three days of farm logs with disease rules and suggests a recovery plan.
- **Image diagnosis:** classifies pig and chicken photos with EfficientNet-based models.
- **Camera monitoring:** tracks animals with YOLO and reports huddling and lack of movement.
- **AI assistant and AI vet:** answers questions from a document knowledge base, by chat or with a video avatar.
- **Vaccine roadmap:** a four-week prevention plan for each disease.
- **Learning and schemes:** biosecurity lessons and government scheme recommendations.

The web app also has a biosecurity assessment and a language selector.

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
