from app.execution.sandbox import run_in_sandbox

def run_performance_benchmark(user_code: str) -> dict:
    """
    Benchmarks code over multiple size inputs to create empirical curve dataset.
    """
    input_sizes = [10, 50, 100, 200, 500]
    points = []
    
    timeout_encountered = False
    error_message = None
    
    for n in input_sizes:
        # Give larger timeout for bigger inputs, up to 1.5s
        res = run_in_sandbox(user_code, n, timeout_sec=1.5)
        
        if res["success"]:
            points.append({
                "n": n,
                "runtime_ms": res["runtime_ms"],
                "stdout_sample": res["stdout"][:50] + ("..." if len(res["stdout"]) > 50 else "")
            })
        else:
            # If we hit an error (e.g., TimeoutExpired or RuntimeError), we stop and flag it
            timeout_encountered = (res.get("error") == "TimeoutExpired")
            error_message = res.get("message", "Execution error during benchmark.")
            break
            
    return {
        "success": len(points) > 0,
        "points": points,
        "timeout_halted": timeout_encountered,
        "error_message": error_message
    }
