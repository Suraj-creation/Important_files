Create a single, self-contained Python script that embeds a full-stack web application using HTML, CSS, and JavaScript for the frontend, and FastAPI (Python) for the backend. This script should run locally for preview purposes only—no database, external dependencies, infrastructure, or package installations are required beyond what's importable in a standard Python environment (assume FastAPI, Uvicorn, and Google Generative AI libraries are available). Use the Gemini AI API as the LLM model; I'll provide the API key later if needed.

The application's vision is to provide CBSE Board students in India (classes 1-12) with an engaging, deep, and comprehensive understanding of textbook concepts—from fundamentals to advanced topics, theoretical foundations to practical applications—through AI-driven explanations and interactions.

Build a beautifully designed, motivating UI/UX with clean, intuitive layouts, vibrant colors, smooth animations, and responsive design for desktop/mobile use.

Key Features:

1. **API Key Handling (Top-Right Corner):**  
   * Display a prominent input field in the top-right corner for users to enter their own Gemini AI API key.  
   * Prioritize the user-provided key if entered and valid.  
   * If no key is provided or it's invalid, fallback to a default key stored in a .env file (simulate this in code with a hardcoded fallback for preview).  
   * Prompt users initially to enter their key via a modal or alert; if skipped or failed, use the fallback.  
2. **User Onboarding and Setup:**  
   * Since students typically study one class per year, start with a dropdown or selection prompt: "Which class do you study in?" (options: Class 1 to Class 12).  
   * Next, prompt to select subjects relevant to the chosen class (e.g., Math, Science, English—hardcode common CBSE subjects per class for simplicity).  
   * For each selected subject, allow uploading PDF textbooks (or similar docs/text files) via a file upload interface.  
   * Upon upload, the AI (Gemini) must process the PDF thoroughly in the backend: extract text, build a comprehensive context, and index core concepts for later use (store in memory/session for this preview).  
3. **PDF Preview and Interaction:**  
   * Provide a full-page, readable PDF viewer that's easily scrollable page-by-page (use JavaScript libraries like PDF.js if embeddable, or simulate with text extraction for simplicity).  
   * Users can select any text (terms, paragraphs, keywords, lines) in the preview via mouse highlight or tap.  
   * On selection:  
     * Split the screen layout: Left half remains the PDF preview (resized but still scrollable/selectable).  
     * Right half displays an AI-generated, comprehensive, detailed, elaborated expansion of the selected text—using Gemini AI to explain concepts deeply, from fundamentals to applications, with engaging, creative narratives.  
     * The prompt to Gemini should emphasize comprehensive understanding, contextual relevance to the textbook, and educational depth.  
4. **Chat Functionality in Explanation Panel:**  
   * The right-half explanation panel includes a built-in chat interface at the bottom.  
   * The chat starts with the initial AI expansion as context.  
   * Users can ask follow-up questions or continue discussions; each chat message appends to the context for Gemini, ensuring continuity (e.g., "Explain this further" or "Give examples").  
   * Responses should be detailed, engaging, and educationally enriching.

Ensure the app is secure (no real .env exposure in preview), efficient (minimal latency), and error-handling robust (e.g., invalid selections, API failures). Output the complete, runnable Python script.

