import os
import sys
sys.path.append(os.path.abspath('.'))

from src.utils.llms import llm
from src.utils.helpers import PROMPTS_V2

prompt = PROMPTS_V2.get("extraction_prompt", "")
query = "i am data scientist and i want to become the teacher give me roadmap"
resume = ""

response = llm.invoke(prompt + f'\nQuery: "{query}"\nResume:{resume[:1500]}')
print(response.content.strip())
