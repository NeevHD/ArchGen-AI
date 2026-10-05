import os
import json
import uuid
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Request, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import asyncio
import random
from google import genai
from google.genai import types

load_dotenv()

# --- Logging Setup (CloudWatch Prep) ---
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ArchGenAI")

app = FastAPI(title="AWS Architecture Generator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client()

# --- AWS Service Clients Prep ---
# These are stubbed/prepared. If AWS_REGION is set, we'd initialize real boto3 clients.
AWS_REGION = os.getenv("AWS_REGION")
DYNAMO_TABLE = os.getenv("DYNAMODB_TABLE_NAME")
S3_BUCKET = os.getenv("S3_BUCKET_NAME")

def is_aws_configured():
    return bool(AWS_REGION and DYNAMO_TABLE and S3_BUCKET)

# --- Pydantic Models for LLM Structured Output ---

class ServiceNode(BaseModel):
    id: str = Field(..., description="Unique identifier for the service node (e.g., 'vpc', 'ec2_api')")
    type: str = Field(..., description="The AWS service name/type (e.g., 'EC2', 'RDS', 'S3', 'Lambda', 'API Gateway')")
    label: str = Field(..., description="A human-readable label for the node")
    description: str = Field(..., description="Detailed rationale for why this service was chosen and why it fits requirements")
    alternatives: str = Field(default="None", description="Alternatives for this service and trade-offs")
    monthly_cost_estimate: float = Field(..., description="Estimated monthly cost in USD")
    service_intervals_or_sla: str = Field(..., description="SLA, maintenance intervals, or scaling metrics")

class ServiceConnection(BaseModel):
    source: str = Field(..., description="ID of the source service node")
    target: str = Field(..., description="ID of the target service node")
    label: str = Field(..., description="Description of the connection (e.g., 'reads from', 'triggers', 'hosted in')")

class AlternativeArchitecture(BaseModel):
    title: str = Field(..., description="Title of the alternative architecture")
    description: str = Field(..., description="Description of the alternative use case")
    estimated_monthly_cost: float = Field(..., description="Estimated monthly cost in USD")
    key_differences: str = Field(..., description="How it differs from the main architecture")

class CostOptimization(BaseModel):
    optimized_cost: float = Field(..., description="Optimized estimated cost in USD")
    potential_savings: float = Field(..., description="Potential savings in USD")
    recommendations: List[str] = Field(..., description="Optimization recommendations (e.g., over-provisioned resources)")

class ArchitectureScores(BaseModel):
    overall: int = Field(..., description="Overall score /100")
    security: int = Field(..., description="Security score /100")
    scalability: int = Field(..., description="Scalability score /100")
    reliability: int = Field(..., description="Reliability score /100")
    cost_efficiency: int = Field(..., description="Cost-efficiency score /100")
    performance: int = Field(..., description="Performance score /100")

class ArchitectureAnalysis(BaseModel):
    validation: str = Field(..., description="Architecture validation summary")
    issues: List[str] = Field(..., description="Potential issues and their severity")
    trade_offs: str = Field(..., description="Architecture trade-offs")
    security_analysis: str = Field(..., description="Security analysis")
    scalability_analysis: str = Field(..., description="Scalability analysis")

class ArchitectureSummary(BaseModel):
    overview: str = Field(..., description="High-level summary and justification of the architecture")
    total_monthly_cost: float = Field(..., description="Sum of all estimated monthly costs")
    nodes: List[ServiceNode] = Field(..., description="List of AWS services required")
    edges: List[ServiceConnection] = Field(..., description="List of connections between the services")
    alternatives: List[AlternativeArchitecture] = Field(default_factory=list, description="Alternative architectures")
    cost_optimization: CostOptimization = Field(..., description="Cost optimization analysis")
    scores: ArchitectureScores = Field(..., description="Architecture intelligence scores")
    analysis: ArchitectureAnalysis = Field(..., description="Detailed architecture analysis engine output")

# --- Application Models ---

class GenerateRequest(BaseModel):
    prompt: str

class ArchitectureSaveRequest(BaseModel):
    architecture_id: Optional[str] = None
    name: str
    prompt: str
    data: dict

# --- Middleware (Cognito Prep) ---
async def get_user_id(authorization: Optional[str] = Header(None)):
    # In production, verify the Cognito JWT here.
    # For local/mock, we just return a default user or extract from a mock header.
    if authorization and authorization.startswith("Bearer "):
        return authorization.split(" ")[1] # Using token as user id for mockup
    return "local-user-123"

# --- API Endpoints ---

@app.get("/health")
def health_check():
    return {"status": "ok", "aws_configured": is_aws_configured()}

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

@app.post("/api/generate", response_model=ArchitectureSummary)
async def generate_architecture(req: GenerateRequest, user_id: str = Depends(get_user_id)):
    logger.info(f"Generating architecture for user {user_id}")
    
    max_retries = 3
    base_wait = 2
    
    for attempt in range(1, max_retries + 1):
        try:
            response = await asyncio.to_thread(
                client.models.generate_content,
                model=GEMINI_MODEL,
                contents=req.prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ArchitectureSummary,
                    system_instruction=(
                        "You are an expert AWS Cloud Architect. Generate a professional, highly available, "
                        "and scalable AWS architecture based on the user's natural language requirements. "
                        "Provide accurate service types, realistic cost estimates, detailed rationales, "
                        "clear network connections, cost optimization analysis, and intelligence scores based on best practices. "
                        "Include why each service is chosen and alternatives."
                    )
                ),
            )
            logger.info(f"Architecture generated successfully for user {user_id}")
            return json.loads(response.text)
        except Exception as e:
            # Check if it's a temporary error from google-genai (like 503 or 429)
            status_code = getattr(e, "code", 500)
            is_temporary = status_code in [503, 429]
            
            if is_temporary and attempt < max_retries:
                wait_time = (base_wait ** attempt) + random.uniform(0, 1) # Exponential backoff: ~2s, ~4s, etc
                logger.warning(f"Gemini API unavailable (attempt {attempt}/{max_retries}). Retrying in {wait_time:.2f}s...")
                await asyncio.sleep(wait_time)
            else:
                logger.error(f"Error generating architecture: {e}")
                if is_temporary:
                    return JSONResponse(
                        status_code=503,
                        content={
                            "error": "Gemini is temporarily unavailable",
                            "code": "GEMINI_UNAVAILABLE",
                            "message": "The AI service is temporarily busy. Please try again in a moment."
                        }
                    )
                raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/architectures")
async def save_architecture(req: ArchitectureSaveRequest, user_id: str = Depends(get_user_id)):
    if not is_aws_configured():
        return {"status": "mock_success", "message": "Cloud persistence is not configured. (DynamoDB mock)", "architecture_id": str(uuid.uuid4())}
    
    # DynamoDB Preparation: PutItem
    # item = {
    #     'userId': user_id,
    #     'architectureId': req.architecture_id or str(uuid.uuid4()),
    #     'name': req.name,
    #     'prompt': req.prompt,
    #     'createdAt': datetime.utcnow().isoformat(),
    #     'currentVersion': 1,
    #     'architectureData': json.dumps(req.data)
    # }
    logger.info(f"Saving architecture for user {user_id}")
    return {"status": "success", "architecture_id": req.architecture_id or str(uuid.uuid4())}

@app.get("/api/architectures")
async def list_architectures(user_id: str = Depends(get_user_id)):
    if not is_aws_configured():
        return {"status": "mock_success", "message": "Cloud persistence is not configured.", "architectures": []}
    # DynamoDB Preparation: Query with partition key = userId
    return {"status": "success", "architectures": []}

@app.post("/api/architectures/{architecture_id}/exports")
async def upload_export(architecture_id: str, request: Request, user_id: str = Depends(get_user_id)):
    if not is_aws_configured():
        return {"status": "mock_success", "message": "Cloud persistence is not configured. (S3 mock)", "url": None}
    
    # S3 Preparation: PutObject
    # key = f"archgen/users/{user_id}/architectures/{architecture_id}/exports/export_{datetime.utcnow().timestamp()}.png"
    logger.info(f"Uploading export for {architecture_id} to S3")
    return {"status": "success", "url": "mock_s3_url"}

@app.post("/api/architectures/compare")
async def compare_architectures(req: Dict[str, Any], user_id: str = Depends(get_user_id)):
    # Simple application-side logic for architecture comparison
    logger.info(f"Comparing architectures for user {user_id}")
    return {
        "differences": ["Service difference A", "Service difference B"],
        "cost_difference": 50.0,
        "recommended_option": "Option 1"
    }

@app.get("/api/architectures/{architecture_id}/report")
async def generate_report(architecture_id: str, user_id: str = Depends(get_user_id)):
    logger.info(f"Generating report for architecture {architecture_id}")
    return {
        "title": "Architecture Report",
        "project": "ArchGen",
        "version": 1,
        "timestamp": datetime.utcnow().isoformat(),
        "analysis": "Prepared for full report generation."
    }
