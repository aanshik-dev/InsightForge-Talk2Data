import os
import json
from groq import Groq

class AgentManager:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "llama-3.3-70b-versatile"

    def generate_sql(self, user_query, schema):
        prompt = f"""
        You are a SQL Expert. Generate a SQLite query.
        Schema:
        {schema}
        
        Return ONLY the raw SQL query. No markdown.
        Query: {user_query}
        """
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0
        )
        return response.choices[0].message.content.strip().replace("```sql", "").replace("```", "")

    # def generate_insights(self, query, data):
    #     prompt = f"""
    #     Analyze this data for: {query}
    #     Data: {json.dumps(data[:10])}
        
    #     Return JSON ONLY:
    #     {{
    #         "summary": "string",
    #         "insights": ["insight1", "insight2"],
    #         "chartType": "bar" | "line" | "pie" | "none",
    #         "chartConfig": {{ "xAxis": "col_name", "yAxis": "col_name" }}
    #     }}
    #     """
    #     response = self.client.chat.completions.create(
    #         model=self.model,
    #         messages=[{"role": "user", "content": prompt}],
    #         response_format={{"type": "json_object"}},
    #         temperature=0.1
    #     )
    #     return json.loads(response.choices[0].message.content)
    
    def generate_insights(self, query, data):
        prompt = f"""
        Analyze this data for: {query}
        Data: {json.dumps(data[:10])}
        
        Return JSON ONLY:
        {{
            "summary": "string",
            "insights": ["insight1", "insight2"],
            "chartType": "bar",
            "chartConfig": {{ "xAxis": "col_name", "yAxis": "col_name" }}
        }}
        """
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                # FIX: Ensure this is a simple dict, not nested incorrectly
                response_format={ "type": "json_object" },
                temperature=0.1
            )
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            print(f"Insight Agent Error: {e}")
            # Fallback so the frontend doesn't crash
            return {
                "summary": "Data retrieved successfully.",
                "insights": ["Check raw data table below."],
                "chartType": "none"
            }