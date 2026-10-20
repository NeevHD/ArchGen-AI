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
import boto3
from botocore.exceptions import ClientError
import jwt
from jwt.algorithms import RSAAlgorithm
import requests
load_dotenv()
# --- Logging Setup (CloudWatch Prep) ---
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ArchGenAI")
app = FastAPI(title="AWS Architecture Generator API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://13.60.252.236:8000", "http://13.60.252.236:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
client = genai.Client()
AWS_REGION = os.getenv("AWS_REGION", "eu-north-1")
DYNAMO_TABLE = os.getenv("DYNAMODB_TABLE_NAME", "ArchGenAIArchitectures")
S3_BUCKET = os.getenv("S3_BUCKET_NAME", "archgen-ai-exports-215671569074")
COGNITO_USER_POOL_ID = os.getenv("COGNITO_USER_POOL_ID", "eu-north-1_hVxEOsWJf")
COGNITO_CLIENT_ID = os.getenv("COGNITO_CLIENT_ID", "443nahnbpb2qtk6buce6bhcajn")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
# Boto3 clients
dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
s3_client = boto3.client('s3', region_name=AWS_REGION)
table = dynamodb.Table(DYNAMO_TABLE) if DYNAMO_TABLE else None
def is_aws_configured():
    return bool(AWS_REGION and DYNAMO_TABLE and S3_BUCKET)
jwks_cache = {}
def get_jwks():
    global jwks_cache
    if not jwks_cache:
        url = f"https://cognito-idp.{AWS_REGION}.amazonaws.com/{COGNITO_USER_POOL_ID}/.well-known/jwks.json"
        try:
            response = requests.get(url, timeout=5)
            response.raise_for_status()
            jwks_cache = response.json()
        except Exception as e:
            logger.error(f"Failed to fetch JWKS: {e}")
            raise HTTPException(status_code=500, detail="Authentication configuration error")
    return jwks_cache
async def get_user_id(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    token = authorization.split(" ")[1]
    jwks = get_jwks()
    try:
        unverified_header = jwt.get_unverified_header(token)
        kid = unverified_header.get('kid')
        if not kid:
            raise HTTPException(status_code=401, detail="Invalid token header")
        key = next((k for k in jwks.get('keys', []) if k['kid'] == kid), None)
        if not key:
            raise HTTPException(status_code=401, detail="Public key not found")
        public_key = RSAAlgorithm.from_jwk(json.dumps(key))
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            audience=COGNITO_CLIENT_ID, # For Cognito access tokens, aud is not present, client_id is used. We use options below.
            issuer=f"https://cognito-idp.{AWS_REGION}.amazonaws.com/{COGNITO_USER_POOL_ID}",
            options={"verify_aud": False}
        )
        if payload.get("token_use") != "access":
            raise HTTPException(status_code=401, detail="Token is not an access token")
        if payload.get("client_id") != COGNITO_CLIENT_ID:
            raise HTTPException(status_code=401, detail="Invalid client ID")
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Subject missing from token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Token validation failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid token")
# --- Pydantic Models for LLM Structured Output ---
class ServiceNode(BaseModel):
    id: str = Field(..., description="Unique identifier for the service node")
    type: str = Field(..., description="The AWS service name/type")
    label: str = Field(..., description="A human-readable label for the node")
    description: str = Field(..., description="Detailed rationale")
    alternatives: str = Field(default="None", description="Alternatives for this service")
    monthly_cost_estimate: float = Field(..., description="Estimated monthly cost in USD")
    service_intervals_or_sla: str = Field(..., description="SLA, maintenance intervals, or scaling metrics")
class ServiceConnection(BaseModel):
    source: str = Field(..., description="ID of the source service node")
    target: str = Field(..., description="ID of the target service node")
    label: str = Field(..., description="Description of the connection")
class AlternativeArchitecture(BaseModel):
    title: str = Field(..., description="Title of the alternative architecture")
    description: str = Field(..., description="Description of the alternative use case")
    estimated_monthly_cost: float = Field(..., description="Estimated monthly cost in USD")
    key_differences: str = Field(..., description="How it differs from the main architecture")
class CostOptimization(BaseModel):
    optimized_cost: float = Field(..., description="Optimized estimated cost in USD")
    potential_savings: float = Field(..., description="Potential savings in USD")
    recommendations: List[str] = Field(..., description="Optimization recommendations")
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
class GenerateRequest(BaseModel):
    prompt: str
class ArchitectureSaveRequest(BaseModel):
    architecture_id: Optional[str] = None
    name: str
    prompt: str
    data: dict
class CompareRequest(BaseModel):
    archA: str
    archB: str
# --- API Endpoints ---
@app.get("/health")
def health_check():
    return {"status": "ok", "aws_configured": is_aws_configured()}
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
            return json.loads(response.text)
        except Exception as e:
            status_code = getattr(e, "code", 500)
            is_temporary = status_code in [503, 429]
            if is_temporary and attempt < max_retries:
                wait_time = (base_wait ** attempt) + random.uniform(0, 1)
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
                            "message": "Gemini is temporarily unavailable due to high demand. Your AWS configuration and authentication are working. Please try generation again later."
                        }
                    )
                raise HTTPException(status_code=500, detail="Backend error while calling AI service")
@app.post("/api/architectures")
async def save_architecture(req: ArchitectureSaveRequest, user_id: str = Depends(get_user_id)):
    if not table:
        raise HTTPException(status_code=500, detail="DynamoDB is not configured")
    try:
        current_version = 1
        arch_id = req.architecture_id or str(uuid.uuid4())
        # If architecture_id is provided, check if it exists to increment version
        if req.architecture_id:
            response = table.get_item(Key={'userId': user_id, 'architectureId': arch_id})
            if 'Item' in response:
                current_version = response['Item'].get('currentVersion', 0) + 1
        item = {
            'userId': user_id,
            'architectureId': arch_id,
            'name': req.name,
            'prompt': req.prompt,
            'createdAt': datetime.utcnow().isoformat(),
            'currentVersion': current_version,
            'architectureData': json.dumps(req.data)
        }
        table.put_item(Item=item)
        return {"status": "success", "architecture_id": arch_id, "version": current_version}
    except ClientError as e:
        logger.error(f"DynamoDB error: {e}")
        raise HTTPException(status_code=500, detail="Error saving to database")
@app.get("/api/architectures")
async def list_architectures(user_id: str = Depends(get_user_id)):
    if not table:
        raise HTTPException(status_code=500, detail="DynamoDB is not configured")
    try:
        response = table.query(
            KeyConditionExpression=boto3.dynamodb.conditions.Key('userId').eq(user_id)
        )
        items = response.get('Items', [])
        result = []
        for item in items:
            arch_data = json.loads(item.get('architectureData', '{}'))
            result.append({
                "id": item.get('architectureId'),
                "name": item.get('name'),
                "prompt": item.get('prompt'),
                "createdAt": item.get('createdAt'),
                "currentVersion": item.get('currentVersion', 1),
                "scores": arch_data.get('scores', {}),
                "total_monthly_cost": arch_data.get('total_monthly_cost', 0)
            })
        return {"status": "success", "architectures": result}
    except ClientError as e:
        logger.error(f"DynamoDB query error: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving architectures")
@app.get("/api/architectures/{architecture_id}")
async def get_architecture(architecture_id: str, user_id: str = Depends(get_user_id)):
    if not table:
        raise HTTPException(status_code=500, detail="DynamoDB is not configured")
    try:
        response = table.get_item(Key={'userId': user_id, 'architectureId': architecture_id})
        if 'Item' not in response:
            raise HTTPException(status_code=404, detail="Architecture not found")
        item = response['Item']
        arch_data = json.loads(item.get('architectureData', '{}'))
        return {
            "id": item.get('architectureId'),
            "name": item.get('name'),
            "prompt": item.get('prompt'),
            "currentVersion": item.get('currentVersion', 1),
            "data": arch_data
        }
    except ClientError as e:
        logger.error(f"DynamoDB get error: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving architecture")
@app.post("/api/architectures/{architecture_id}/exports")
async def upload_export(architecture_id: str, request: Request, user_id: str = Depends(get_user_id)):
    if not S3_BUCKET:
        raise HTTPException(status_code=500, detail="S3 is not configured")
    try:
        data = await request.body()
        key = f"archgen/users/{user_id}/architectures/{architecture_id}/exports/export_{datetime.utcnow().timestamp()}.md"
        s3_client.put_object(
            Bucket=S3_BUCKET,
            Key=key,
            Body=data,
            ContentType="text/markdown"
        )
        return {"status": "success", "key": key}
    except ClientError as e:
        logger.error(f"S3 put error: {e}")
        raise HTTPException(status_code=500, detail="Error exporting to S3")
@app.post("/api/architectures/compare")
async def compare_architectures(req: CompareRequest, user_id: str = Depends(get_user_id)):
    if not table:
        raise HTTPException(status_code=500, detail="DynamoDB is not configured")
    try:
        respA = table.get_item(Key={'userId': user_id, 'architectureId': req.archA})
        respB = table.get_item(Key={'userId': user_id, 'architectureId': req.archB})
        if 'Item' not in respA or 'Item' not in respB:
            raise HTTPException(status_code=404, detail="One or both architectures not found")
        archA_data = json.loads(respA['Item']['architectureData'])
        archB_data = json.loads(respB['Item']['architectureData'])
        prompt = f"Compare these two AWS architectures. Arch A: {json.dumps(archA_data)}. Arch B: {json.dumps(archB_data)}. Provide differences, cost difference, and a recommendation based on cost, security, scalability, reliability, and performance. Output JSON with fields: 'differences' (list), 'cost_difference' (float), 'recommended_option' (string), 'trade_offs' (string)."
        response = await asyncio.to_thread(
            client.models.generate_content,
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        return json.loads(response.text)
    except HTTPException:
        raise
    except Exception as e:
        status_code = getattr(e, "code", 500)
        if status_code in [503, 429]:
            return JSONResponse(
                status_code=503,
                content={
                    "error": "Gemini is temporarily unavailable",
                    "code": "GEMINI_UNAVAILABLE",
                    "message": "Gemini is temporarily unavailable due to high demand. Your AWS configuration and authentication are working. Please try again later."
                }
            )
        logger.error(f"Error comparing architectures: {e}")
        raise HTTPException(status_code=500, detail="Failed to compare architectures")
@app.get("/api/architectures/{architecture_id}/report")
async def generate_report(architecture_id: str, user_id: str = Depends(get_user_id)):
    if not table:
        raise HTTPException(status_code=500, detail="DynamoDB is not configured")
    try:
        response = table.get_item(Key={'userId': user_id, 'architectureId': architecture_id})
        if 'Item' not in response:
            raise HTTPException(status_code=404, detail="Architecture not found")
        item = response['Item']
        arch = json.loads(item.get('architectureData', '{}'))
        report_content = f"""
# Architecture Report
## Project: ArchGen AI
### Name: {item.get('name')}
### Version: {item.get('currentVersion', 1)}
### Prompt:
{item.get('prompt')}
### Overview:
{arch.get('overview', '')}
### Cost Analysis:
- Current Estimated Cost: ${arch.get('total_monthly_cost', 0):.2f}
- Optimized Estimated Cost: ${arch.get('cost_optimization', {}).get('optimized_cost', 0):.2f}
- Potential Savings: ${arch.get('cost_optimization', {}).get('potential_savings', 0):.2f}
### Architecture Scores:
- Overall: {arch.get('scores', {}).get('overall', 0)}/100
- Security: {arch.get('scores', {}).get('security', 0)}/100
- Scalability: {arch.get('scores', {}).get('scalability', 0)}/100
- Reliability: {arch.get('scores', {}).get('reliability', 0)}/100
- Performance: {arch.get('scores', {}).get('performance', 0)}/100
- Cost Efficiency: {arch.get('scores', {}).get('cost_efficiency', 0)}/100
### Analysis:
Validation: {arch.get('analysis', {}).get('validation', '')}
Security: {arch.get('analysis', {}).get('security_analysis', '')}
Scalability: {arch.get('analysis', {}).get('scalability_analysis', '')}
Generated at: {datetime.utcnow().isoformat()}
"""
        return {"report": report_content.strip()}
    except ClientError as e:
        logger.error(f"DynamoDB get error: {e}")
        raise HTTPException(status_code=500, detail="Error generating report")
