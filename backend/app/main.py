from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
import os

from app.database import engine, get_db
import app.models as models
from app.models import AnalysisHistory
from app.parsers.python_ast import PythonASTParser
from app.analyzers.engine import analyze_ast
from app.optimizers.suggestions import generate_optimization_suggestions
from app.visualizers.ast_builder import build_ast_visual
from app.visualizers.recursion_tree import generate_recursion_tree
from app.visualizers.graph_data import get_complexity_growth_curves
from app.ai_explainer.explainer import generate_explanation
from app.execution.benchmark import run_performance_benchmark

# Initialize SQLite database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Time & Space Complexity Analyzer API",
    description="Advanced Python AST complexity analyzer, sandbox performance bench, and recommendations platform",
    version="2.0.0"
)

# CORS middleware configuration for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CodeRequest(BaseModel):
    code: str

@app.post("/analyze")
def analyze_code(payload: CodeRequest, db: Session = Depends(get_db)):
    code_content = payload.code
    
    try:
        # Initialize Python AST Parser
        parser = PythonASTParser()
        tree = parser.parse(code_content)
        
        # Core complexity AST diagnostics
        analysis_res = analyze_ast(tree)
        
        # Optimization suggestions
        suggestions = generate_optimization_suggestions(tree)
        
        # AST Visual structure JSON
        ast_tree = build_ast_visual(tree)
        
        # Recursion frame nodes (if recursive pattern exists)
        recursion_tree = None
        pattern = None
        for p in analysis_res.get("detected_patterns", []):
            if p in ("binary_search_recursion", "linear_recursion", "divide_and_conquer", "branching_recursion", "recursive_calls", "memoized_recursion"):
                pattern = p
                break
        if pattern:
            recursion_tree = generate_recursion_tree(pattern)
            
        # Education explanation card details
        explanation = generate_explanation(
            analysis_res["time_complexity"], 
            analysis_res["detected_patterns"]
        )
        
        # Persist report run to SQLite history
        db_record = AnalysisHistory(
            filename="solution.py",
            code=code_content,
            time_complexity=analysis_res["time_complexity"],
            space_complexity=analysis_res["space_complexity"],
            confidence=analysis_res["confidence"],
            details=analysis_res["details"]
        )
        db.add(db_record)
        db.commit()
        db.refresh(db_record)
        
        return {
            "success": True,
            "id": db_record.id,
            "time_complexity": analysis_res["time_complexity"],
            "space_complexity": analysis_res["space_complexity"],
            "confidence": analysis_res["confidence"],
            "details": analysis_res["details"],
            "detected_patterns": analysis_res["detected_patterns"],
            "suggestions": suggestions,
            "ast_tree": ast_tree,
            "recursion_tree": recursion_tree,
            "explanation": explanation
        }
        
    except SyntaxError as e:
        return {
            "success": False,
            "error": "SyntaxError",
            "message": f"Syntax error at line {e.lineno}, column {e.offset}",
            "line": e.lineno,
            "offset": e.offset,
            "text": e.text,
            "time_complexity": "N/A",
            "space_complexity": "N/A",
            "details": f"SyntaxError: {str(e)}"
        }
    except Exception as e:
        return {
            "success": False,
            "error": type(e).__name__,
            "message": str(e),
            "line": getattr(e, "lineno", None),
            "offset": getattr(e, "offset", None),
            "text": getattr(e, "text", None),
            "time_complexity": "N/A",
            "space_complexity": "N/A",
            "details": f"Analysis failed: {str(e)}"
        }

@app.post("/benchmark")
def benchmark_code(payload: CodeRequest):
    # Isolated performance runner (runs user code for N bounds inside subprocess)
    bench_res = run_performance_benchmark(payload.code)
    
    # Retrieve mathematical growth lines coordinates (Recharts overlay reference)
    curves = get_complexity_growth_curves()
    
    return {
        "success": bench_res["success"],
        "points": bench_res.get("points", []),
        "timeout_halted": bench_res.get("timeout_halted", False),
        "error_message": bench_res.get("error_message"),
        "curves": curves
    }

@app.get("/history")
def get_history(db: Session = Depends(get_db)):
    # Returns latest 20 analysis queries from database
    records = db.query(AnalysisHistory).order_by(AnalysisHistory.created_at.desc()).limit(20).all()
    return [
        {
            "id": r.id,
            "filename": r.filename,
            "code": r.code,
            "time_complexity": r.time_complexity,
            "space_complexity": r.space_complexity,
            "confidence": r.confidence,
            "details": r.details,
            "created_at": r.created_at.isoformat()
        }
        for r in records
    ]

@app.delete("/history/{record_id}")
def delete_history_item(record_id: int, db: Session = Depends(get_db)):
    record = db.query(AnalysisHistory).filter(AnalysisHistory.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Analysis record not found")
    db.delete(record)
    db.commit()
    return {"success": True, "message": f"Record {record_id} deleted successfully"}

@app.get("/health")
def health_check():
    return {"status": "healthy", "version": "2.0.0"}
