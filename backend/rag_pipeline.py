import requests

def generate_answer(query, context_chunks):
    context = "\n\n".join(context_chunks)

    prompt = f"""
You are a smart AI Study Assistant.

Follow these rules carefully:

1. Answer ONLY from the given context
2. Choose response format based on question:
   - If question asks for "list", "questions", "points" → return numbered list
   - If question asks "what is", "define" → give short definition (2-3 lines)
   - If question asks "explain" → give short structured explanation
3. Keep answers clean and readable
4. Do NOT use long paragraphs
5. Do NOT return JSON

Context:
{context}

Question:
{query}

Answer:
"""

    try:
        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "phi3",
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.3
                }
            }
        )

        data = response.json()

        print("OLLAMA RESPONSE:", data)  # debug

        raw_output = data.get("response", "").strip()

        if not raw_output:
            return "⚠️ No answer generated."

        return raw_output

    except Exception as e:
        print("ERROR:", e)
        return "❌ Error generating answer"