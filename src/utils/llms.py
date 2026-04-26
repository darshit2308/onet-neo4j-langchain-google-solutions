# src/utils/llm.py
import os
from dotenv import load_dotenv
from pathlib import Path
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings



root = Path(__file__).resolve().parent.parent.parent
load_dotenv(root / ".env")


llm = ChatGoogleGenerativeAI(
    model="gemma-3-27b-it", 
    temperature=0.5,
    google_api_key=os.getenv("GOOGLE_API_KEY")
)

class FixedGoogleEmbeddings(GoogleGenerativeAIEmbeddings):
    def embed_query(self,text:str):
        print("⚠️ WARNING: USING FAKE EMBEDDINGS. PLEASE SET A VALID GOOGLE_API_KEY IN .env")
        return [0.0] * 768
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        print("⚠️ WARNING: USING FAKE EMBEDDINGS. PLEASE SET A VALID GOOGLE_API_KEY IN .env")
        return [[0.0] * 768 for _ in texts]

try:
    # Test if the API key is valid
    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001",
        google_api_key=os.getenv("GOOGLE_API_KEY")
    )
    embeddings.embed_query("test")
except Exception as e:
    print(f"❌ Gemini API Key Invalid or Missing: {e}")
    print("⚠️ Falling back to Mock Embeddings. The AI will not be able to retrieve O*NET data.")
    embeddings = FixedGoogleEmbeddings(
        model="models/gemini-embedding-001",
        google_api_key=os.getenv("GOOGLE_API_KEY") or "dummy"
    )

