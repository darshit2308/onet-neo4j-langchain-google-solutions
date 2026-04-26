# src/utils/helpers.py
import yaml
from pathlib import Path
import os
import json
from typing import Any,Optional

def load_prompts():
    """Loads the YAML configuration for AI prompts."""
    root = Path(__file__).resolve().parent.parent.parent
    prompt_path = root / "config" / "prompts.yaml"

    with open(prompt_path, "r") as f:
        return yaml.safe_load(f)


PROMPTS = load_prompts()

def load_v2_prompts():
    root = Path(__file__).resolve().parent.parent.parent
    prompt_path = root/"config"/"prompts_v2.yaml"

    if not prompt_path.exists():
        prompt_path = root/"config"/"prompts.yaml"

    with open(prompt_path,"r",encoding="utf-8") as f:
        return yaml.safe_load(f)
    
PROMPTS_V2 = load_v2_prompts()



def get_text_content(response) -> str:
    """Safely extract text from an LLM response.
    
    Newer Gemini models (gemini-flash-latest, etc.) return .content as a
    list of content-part dicts instead of a plain string.  This helper
    normalises both formats to a single string.
    """
    content = response.content if hasattr(response, "content") else response
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, dict):
                text = item.get("text") or item.get("content") or ""
                if text:
                    parts.append(str(text))
            elif isinstance(item, str):
                parts.append(item)
            else:
                text = getattr(item, "text", None)
                if text:
                    parts.append(str(text))
        return "".join(parts).strip()
    return str(content).strip()


def safe_json_loads(text,default:Any):
    """Robust JSON parser for messy LLM  outputs"""
    if not isinstance(text, str):
        text = get_text_content(text) if hasattr(text, 'content') else str(text)
    text = text.strip()
    try:
        if "{" in text and "}" in text:
            fixed = text[text.index("{"):text.rindex("}")+1]
            return json.loads(fixed)
        if "[" in text and "]" in text:
            fixed = text[text.index("["):text.rindex("]") + 1]
            return json.loads(fixed)
        
    except Exception:
        pass
    return default

def clean_role(role:Optional[str])->Optional[str]:
    """Standardizes job titles"""
    return role.strip().lower() if isinstance(role,str) else None

def pick_role_for_lookup(state) -> Optional[str]:
    """Fallback logic for finding the relevant job title."""
    return (
        state.get("current_role")
        or state.get("target_role")
        or (state.get("locator_data") or {}).get("title")
    )


