from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import os

from backend.vector_store import VectorStore
from backend.pdf_loader import extract_text_from_pdf
from backend.text_splitter import split_text
from backend.embeddings import get_embeddings
from backend.rag_pipeline import generate_answer

app = FastAPI()

# 🔥 CORS FIX (VERY IMPORTANT)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow frontend (React)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global vector store
vector_store = None

UPLOAD_DIR = "data/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.get("/")
def home():
    return {"message": "AI Study Assistant is running 🚀"}


# 📄 Upload PDF
@app.post("/upload-pdf/")
async def upload_pdf(file: UploadFile = File(...)):
    global vector_store

    file_path = os.path.join(UPLOAD_DIR, file.filename)

    # Save file
    with open(file_path, "wb") as f:
        f.write(await file.read())

    # Extract text
    extracted_text = extract_text_from_pdf(file_path)

    # Split text into chunks
    chunks = split_text(extracted_text)

    # Generate embeddings
    embeddings = get_embeddings(chunks)

    # Store in FAISS
    vector_store = VectorStore(embeddings.shape[1])
    vector_store.add_embeddings(embeddings, chunks)

    # ✅ CLEAN JSON RESPONSE
    return {
        "message": "PDF uploaded and processed successfully ✅",
        "filename": file.filename
    }


# 💬 Ask Question
@app.post("/ask/")
async def ask_question(query: str):
    global vector_store

    if vector_store is None:
        return {"answer": "⚠️ Please upload a PDF first"}

    # Convert query to embedding
    query_embedding = get_embeddings([query])[0]

    # Retrieve relevant chunks
    relevant_chunks = vector_store.search(query_embedding)

    # Generate answer
    answer = generate_answer(query, relevant_chunks)

    return {
        "question": query,
        "answer": answer,
        "sources": relevant_chunks
    }