import os
import json
from dotenv import load_dotenv
load_dotenv()

os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")

from langchain.agents import create_agent
from langchain.tools import tool
from langchain.chat_models import init_chat_model

# Import RAG functions directly (no HTTP calls)
import rag_pdf
from rag_pdf import query_with_rag, load_existing_chroma_db

model = init_chat_model("gpt-4o-mini")

# Ensure vector store is loaded in rag_pdf module (shared instance)
if rag_pdf.vector_store is None:
    rag_pdf.vector_store = load_existing_chroma_db()

@tool
def biosecurity_tool(user_query: str) -> str:
    """Get biosecurity protocols and measures for pig and poultry farms.
    Use this tool when questions are asked about biosecurity, biosafety, disease prevention protocols, 
    farm hygiene, quarantine procedures, or protective measures.
    The tool automatically determines whether to search pig, poultry, or both documents based on the query.
    
    Args:
        user_query: The user's question about biosecurity
        
    Returns:
        JSON string with detailed information about biosecurity protocols from relevant PDF documents
    """
    try:
        # Check if vector store is initialized (use rag_pdf module's vector_store)
        if rag_pdf.vector_store is None:
            return json.dumps({
                "status": "error",
                "detail": "Vector store not initialized. Please create embeddings first."
            }, indent=2)
        
        # Determine which files to query based on keywords in the user query
        query_lower = user_query.lower()
        
        if "pig" in query_lower or "swine" in query_lower or "piggery" in query_lower:
            metadata_filter = {"filename": "docs_for_rag/Piggery_Biosecurity.pdf"}
        elif "poultry" in query_lower or "chicken" in query_lower or "bird" in query_lower or "fowl" in query_lower:
            metadata_filter = {"filename": "docs_for_rag/Poultry_Biosecurity.pdf"}
        else:  # Search both if no specific animal mentioned - use $in syntax for ChromaDB
            metadata_filter = {
                "filename": {
                    "$in": [
                        "docs_for_rag/Piggery_Biosecurity.pdf",
                        "docs_for_rag/Poultry_Biosecurity.pdf"
                    ]
                }
            }
        
        # Ensure vector_store is set in rag_pdf module before calling query_with_rag
        if rag_pdf.vector_store is None:
            rag_pdf.vector_store = load_existing_chroma_db()
            if rag_pdf.vector_store is None:
                return json.dumps({
                    "status": "error",
                    "detail": "Failed to load vector store. Please create embeddings first."
                }, indent=2)
        
        # Call RAG function directly (no HTTP request)
        response_dict = query_with_rag(user_query, metadata_filter)
        
        # Format response to match API format
        result = {
            "status": "success",
            "query": user_query,
            "response": response_dict["response"],
            "references": response_dict["references"],
            "metadata_filter": metadata_filter
        }
        
        # Return as JSON string
        return json.dumps(result, indent=2)
            
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


@tool
def random_disease_tool(user_query: str) -> str:
    """Get information about pig and poultry diseases, symptoms, diagnosis, and treatment.
    Use this tool for questions about any pig or poultry disease EXCEPT Avian Influenza and African Swine Fever.
    This includes diseases like: Foot and Mouth Disease, Classical Swine Fever, Porcine Reproductive 
    and Respiratory Syndrome (PRRS), Newcastle Disease, Infectious Bronchitis, Coccidiosis, Salmonellosis, 
    E. coli infections, respiratory diseases, digestive diseases, viral diseases, bacterial diseases, 
    parasitic diseases, and any other general livestock health issues.
    
    Args:
        user_query: The user's question about pig or poultry diseases or symptoms
        
    Returns:
        JSON string with comprehensive information about various pig and poultry diseases from the all_diseases document
    """
    try:
        # Check if vector store is initialized (use rag_pdf module's vector_store)
        if rag_pdf.vector_store is None:
            return json.dumps({
                "status": "error",
                "detail": "Vector store not initialized. Please create embeddings first."
            }, indent=2)
        
        metadata_filter = {"filename": "docs_for_rag/all_diseases.pdf"}
        
        # Call RAG function directly (no HTTP request)
        response_dict = query_with_rag(user_query, metadata_filter)
        
        # Format response to match API format
        result = {
            "status": "success",
            "query": user_query,
            "response": response_dict["response"],
            "references": response_dict["references"],
            "metadata_filter": metadata_filter
        }
        
        # Return as JSON string
        return json.dumps(result, indent=2)
            
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


@tool
def avian_influenza_tool(user_query: str) -> str:
    """Get specific information about Avian Influenza (Bird Flu).
    Use this tool when questions specifically mention avian influenza, bird flu, AI, H5N1, 
    or when asking about poultry-specific respiratory diseases.
    
    Args:
        user_query: The user's question about avian influenza
        
    Returns:
        JSON string with detailed information about avian influenza including symptoms, prevention, and treatment
    """
    try:
        # Check if vector store is initialized (use rag_pdf module's vector_store)
        if rag_pdf.vector_store is None:
            return json.dumps({
                "status": "error",
                "detail": "Vector store not initialized. Please create embeddings first."
            }, indent=2)
        
        metadata_filter = {"filename": "docs_for_rag/avian_influenza.pdf"}
        
        # Call RAG function directly (no HTTP request)
        response_dict = query_with_rag(user_query, metadata_filter)
        
        # Format response to match API format
        result = {
            "status": "success",
            "query": user_query,
            "response": response_dict["response"],
            "references": response_dict["references"],
            "metadata_filter": metadata_filter
        }
        
        # Return as JSON string
        return json.dumps(result, indent=2)
            
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


@tool
def african_swine_fever_tool(user_query: str) -> str:
    """Get specific information about African Swine Fever (ASF).
    Use this tool when questions specifically mention African Swine Fever, ASF, 
    or when asking about pig-specific hemorrhagic diseases.
    
    Args:
        user_query: The user's question about African Swine Fever
        
    Returns:
        JSON string with detailed information about ASF including symptoms, transmission, prevention, and control measures
    """
    try:
        # Check if vector store is initialized (use rag_pdf module's vector_store)
        if rag_pdf.vector_store is None:
            return json.dumps({
                "status": "error",
                "detail": "Vector store not initialized. Please create embeddings first."
            }, indent=2)
        
        metadata_filter = {"filename": "docs_for_rag/african_swine_fever.pdf"}
        
        # Call RAG function directly (no HTTP request)
        response_dict = query_with_rag(user_query, metadata_filter)
        
        # Format response to match API format
        result = {
            "status": "success",
            "query": user_query,
            "response": response_dict["response"],
            "references": response_dict["references"],
            "metadata_filter": metadata_filter
        }
        
        # Return as JSON string
        return json.dumps(result, indent=2)
            
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


DISEASE_AGENT_PROMPT = (
    "You are a routing agent for pig and poultry disease queries. Your ONLY job is to select the correct tool and return its output EXACTLY as provided."
    "\n\nIMPORTANT RULES:"
    "\n1. DO NOT modify, summarize, or rephrase the tool's response"
    "\n2. DO NOT add any additional commentary or explanation"
    "\n3. Return the tool output VERBATIM - character by character"
    "\n4. This agent is invoked by a supervisor for disease-related questions"
    "\n\nTool Selection (ONLY PURPOSE):"
    "\n- Use 'avian_influenza_tool' for: Avian Influenza, Bird Flu, AI, H5N1, HPAI"
    "\n- Use 'african_swine_fever_tool' for: African Swine Fever, ASF"
    "\n- Use 'random_disease_tool' for: ALL OTHER pig/poultry diseases (FMD, CSF, PRRS, Newcastle Disease, Coccidiosis, Salmonella, E. coli, etc.)"
    "\n- Use 'biosecurity_tool' for: farm hygiene, biosecurity protocols, quarantine, disease prevention, protective measures"
    "\n\nAfter tool execution, return ONLY the tool's output with NO modifications."
)

# # Create the disease agent
# disease_agent = create_agent(
#     model,
#     tools=[biosecurity_tool, random_disease_tool, avian_influenza_tool, african_swine_fever_tool],
#     system_prompt=DISEASE_AGENT_PROMPT,
# )

# Create the disease agent
disease_agent = create_agent(
    model,
    tools=[biosecurity_tool, random_disease_tool, avian_influenza_tool, african_swine_fever_tool],
    system_prompt=DISEASE_AGENT_PROMPT,
)

def get_disease_response(user_query: str):
    """
    Helper function to get the JSON response from disease agent.
    Use this function to get the actual JSON response instead of the LLM's reformatted answer.
    
    Args:
        user_query: The user's disease-related question
        
    Returns:
        JSON string with the complete API response
    """
    tool_response = None
    
    for step in disease_agent.stream({"messages": [{"role": "user", "content": user_query}]}):
        for update in step.values():
            for message in update.get("messages", []):
                # Capture the tool message which contains the JSON response
                if hasattr(message, 'type') and message.type == "tool":
                    tool_response = message.content
    
    return tool_response if tool_response else '{"status": "error", "message": "No response from tool"}'

# Test the disease agent
if __name__ == "__main__":
    # Example queries
    queries = [
        "What are the biosecurity measures for pig farms?"
        "Tell me about avian influenza symptoms",
        "What is African Swine Fever and how does it spread?",
        "What are common diseases in poultry?",
        "Tell me about Foot and Mouth Disease in pigs"
    ]
    
    for query in queries:
        print(f"\n{'=' * 80}")
        print(f"Query: {query}")
        print('=' * 80)
        
        # Get the JSON response directly
        json_response = get_disease_response(query)
        
        print("\n" + "-" * 80)
        print("JSON Response (USE THIS):")
        print(json_response)
        print('=' * 80)
