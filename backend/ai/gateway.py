import os
import json
import urllib.request
from typing import Optional


def call_llm_gateway(
    system_prompt: str,
    user_prompt: str,
    language: str = "en",
) -> Optional[str]:
    """
    Provider-agnostic LLM Gateway supporting best free-tier & open-source models:
    1. Groq Free Tier (Llama 3.3 70B Versatile - open-source, ultra-fast) via GROQ_API_KEY
    2. Google Gemini Free Tier (gemini-2.5-flash) via GEMINI_API_KEY
    3. OpenRouter Free Open-Source Models via OPENROUTER_API_KEY
    Returns None if no API key is configured so caller falls back to grounded retrieval.
    """
    lang_note = {"en": "English", "hi": "Hindi (with standard CBSE English accounting terms preserved)", "ta": "Tamil (with standard CBSE English accounting terms preserved)"}.get(language, "English")
    full_system = f"{system_prompt}\nRespond clearly in {lang_note}. Be concise, structured, and accurate to CBSE Class XII 2026-27 marking schemes."

    # 1. Groq (Open-Source Llama 3.3 70B — Free Tier)
    groq_key = os.getenv("GROQ_API_KEY")
    if groq_key:
        try:
            req = urllib.request.Request(
                "https://api.groq.com/openai/v1/chat/completions",
                data=json.dumps({
                    "model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
                    "messages": [
                        {"role": "system", "content": full_system},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                    "max_tokens": 900,
                }).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"]
        except Exception:
            pass

    # 2. Google Gemini (Free Tier)
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        try:
            model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={gemini_key}"
            req = urllib.request.Request(
                url,
                data=json.dumps({
                    "contents": [{"parts": [{"text": f"{full_system}\n\nStudent Question:\n{user_prompt}"}]}],
                }).encode("utf-8"),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["candidates"][0]["content"]["parts"][0]["text"]
        except Exception:
            pass

    # 3. OpenRouter (Free Open-Source Models)
    or_key = os.getenv("OPENROUTER_API_KEY")
    if or_key:
        try:
            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/chat/completions",
                data=json.dumps({
                    "model": os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free"),
                    "messages": [
                        {"role": "system", "content": full_system},
                        {"role": "user", "content": user_prompt},
                    ],
                }).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {or_key}",
                    "Content-Type": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"]
        except Exception:
            pass

    return None
