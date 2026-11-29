<p align="center">
  <img src="docs/readme/project-art.webp" alt="Textbook open to the bookmarked passage behind a question" width="220">
</p>

<h1 align="center">Gemini CBSE Classroom</h1>

<p align="center"><strong>Let a learner ask questions about a textbook passage while staying close to the source material.</strong></p>

A CBSE classroom prototype with a FastAPI backend and an optional React/MUI interface. The PDF viewer supports selecting text and sending it for expansion or follow-up chat. The backend keeps preview state in memory.

## From page to explanation

The [developer specification](Full_Developer_Specification.md) walks through PDF ingestion, page rendering, text selection, expansion, and follow-up requests. [app.py](app.py) implements the same-origin preview and API; the [React frontend](src/App.GeminiClassroom.tsx) organizes the PDF viewer and chat separately.

## Run the demo

Create and activate a Python 3.10+ virtual environment.

```sh
python -m pip install -r requirements.txt
python -m uvicorn app:app --reload --port 8000
```

Open `http://127.0.0.1:8000`. To work on the optional React frontend, use Node.js 18+, then run `npm ci` and `npm run dev`. Configure your own provider settings according to the developer specification.

## Author

**Repository maintainer** [Suraj Kumar](https://github.com/Suraj-creation).
