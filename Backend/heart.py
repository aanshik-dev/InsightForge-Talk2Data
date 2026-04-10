import os
import pandas as pd
from google import genai # New import
from google.genai import types
from dotenv import load_dotenv
import json

load_dotenv()

# Initialize the newer client
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def get_engine_response():
    # ... (Keep your data loading logic exactly as it was) ...
    path = "../Resources/Dataset/"
    customers_df = pd.read_csv(f"{path}customers.csv")
    accounts_df = pd.read_csv(f"{path}accounts.csv")
    transactions_df = pd.read_csv(f"{path}transactions.csv")
    tickets_df = pd.read_csv(f"{path}support_tickets.csv")

    with open("metrics_dictionary.json", "r") as f:
        metrics = json.load(f)

    with open("query.txt", "r") as f:
        user_query = f.read()

    context = f"""
    You are a data assistant for a bank. Answer using these dataframes: 
    'customers_df', 'accounts_df', 'transactions_df', 'tickets_df'.
    Metric Definitions: {metrics}
    
    Task: Write ONLY the Python pandas code to answer: "{user_query}"
    Assign the final result to a variable named 'final_result'.
    """

    # New way to generate content
    response = client.models.generate_content(
        model='gemini-1.5-flash',
        contents=context
    )
    
    # Extract text from the new response object
    code = response.text.replace('```python', '').replace('```', '').strip()

    # ... (Keep your exec and narrative logic below) ...
    local_env = {
        'pd': pd, 
        'customers_df': customers_df, 
        'accounts_df': accounts_df, 
        'transactions_df': transactions_df, 
        'tickets_df': tickets_df
    }
    exec(code, {}, local_env)
    raw_data = local_env.get('final_result')

    # Narrative explanation
    summary_prompt = f"The data result is: {raw_data}. Explain this in simple, everyday language for a non-expert. Mention the data source used."
    explanation_resp = client.models.generate_content(
        model='gemini-1.5-flash',
        contents=summary_prompt
    )
    explanation = explanation_resp.text

    with open("output.txt", "w") as f:
        f.write(f"INSIGHT: {explanation}\n\nRAW DATA: {raw_data}")

if __name__ == "__main__":
    get_engine_response()
    print("Response generated in output.txt")