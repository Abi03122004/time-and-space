import subprocess
import os
import sys
import time
import ast
import tempfile

def create_temp_runner_code(user_code: str, n_val: int) -> str:
    """
    Analyzes user code AST and wraps it to assign n = n_val,
    and calls the first function automatically if it is not called.
    """
    # Prepend coding cookie for safety on Windows
    wrapped_code = "# -*- coding: utf-8 -*-\n"
    wrapped_code += f"n = {n_val}\n"
    wrapped_code += user_code
    
    # Check if there is a function definition that should be invoked
    try:
        tree = ast.parse(user_code)
        func_defs = [node for node in tree.body if isinstance(node, ast.FunctionDef)]
        if func_defs:
            first_func = func_defs[0]
            func_name = first_func.name
            params = [arg.arg for arg in first_func.args.args]
            
            # If function has parameters, call it with n
            if len(params) == 1:
                wrapped_code += f"\n\n# Auto-invocation by Sandbox\n{func_name}(n)\n"
            elif len(params) == 0:
                wrapped_code += f"\n\n# Auto-invocation by Sandbox\n{func_name}()\n"
    except Exception:
        pass
        
    return wrapped_code

def run_in_sandbox(user_code: str, n_val: int, timeout_sec: float = 1.0) -> dict:
    """
    Executes Python code in a sandboxed subprocess and returns runtime performance.
    """
    temp_dir = os.path.dirname(os.path.abspath(__file__))
    fd, temp_path = tempfile.mkstemp(suffix=".py", dir=temp_dir)
    
    runner_code = create_temp_runner_code(user_code, n_val)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as tmp:
            tmp.write(runner_code)
            
        start_time = time.perf_counter()
        
        # Run subprocess with timeout forcing UTF-8 execution mode
        result = subprocess.run(
            [sys.executable, "-X", "utf8", temp_path],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=timeout_sec
        )
        
        end_time = time.perf_counter()
        execution_time = (end_time - start_time) * 1000.0  # Convert to ms
        
        if result.returncode != 0:
            return {
                "success": False,
                "error": "RuntimeError",
                "message": result.stderr.strip()
            }
            
        return {
            "success": True,
            "runtime_ms": round(execution_time, 3),
            "stdout": result.stdout.strip(),
            "n": n_val
        }
        
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "error": "TimeoutExpired",
            "message": f"Execution exceeded sandbox limit of {timeout_sec}s. Potential infinite loop."
        }
    except Exception as e:
        return {
            "success": False,
            "error": "SandboxError",
            "message": str(e)
        }
    finally:
        # Clean up temporary runner file safely
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass
