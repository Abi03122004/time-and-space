import ast
import builtins
from app.parsers.base import BaseParser

class StaticAnalysisNameError(NameError):
    def __init__(self, message, lineno=None, offset=None, text=None):
        super().__init__(message)
        self.lineno = lineno
        self.offset = offset
        self.text = text

class StaticNameChecker(ast.NodeVisitor):
    def __init__(self):
        self.scopes = [set()] # Stack of scopes, starting with global scope
        self.undefined = set()
        self.builtins = set(dir(builtins))
        self.builtins.add('n') # Injected parameter
        self.builtins.add('__file__')
        self.builtins.add('__name__')

    def push_scope(self):
        self.scopes.append(set())

    def pop_scope(self):
        self.scopes.pop()

    def define(self, name):
        self.scopes[-1].add(name)

    def is_defined(self, name):
        for scope in reversed(self.scopes):
            if name in scope:
                return True
        return name in self.builtins

    def visit_Name(self, node):
        if isinstance(node.ctx, ast.Store):
            self.define(node.id)
        elif isinstance(node.ctx, ast.Load):
            if not self.is_defined(node.id):
                self.undefined.add((node.id, node.lineno, node.col_offset))
        self.generic_visit(node)

    def visit_FunctionDef(self, node):
        self.define(node.name)
        self.push_scope()
        for arg in getattr(node.args, 'posonlyargs', []):
            self.define(arg.arg)
        for arg in node.args.args:
            self.define(arg.arg)
        for arg in node.args.kwonlyargs:
            self.define(arg.arg)
        if node.args.vararg:
            self.define(node.args.vararg.arg)
        if node.args.kwarg:
            self.define(node.args.kwarg.arg)
        self.generic_visit(node)
        self.pop_scope()

    def visit_AsyncFunctionDef(self, node):
        self.visit_FunctionDef(node)

    def visit_ClassDef(self, node):
        self.define(node.name)
        self.push_scope()
        self.generic_visit(node)
        self.pop_scope()

    def visit_Import(self, node):
        for alias in node.names:
            name = alias.asname or alias.name.split('.')[0]
            self.define(name)
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        for alias in node.names:
            name = alias.asname or alias.name
            self.define(name)
        self.generic_visit(node)

    def visit_ListComp(self, node):
        self.push_scope()
        for gen in node.generators:
            self.visit(gen)
        self.visit(node.elt)
        self.pop_scope()

    def visit_SetComp(self, node):
        self.visit_ListComp(node)

    def visit_GeneratorExp(self, node):
        self.visit_ListComp(node)

    def visit_DictComp(self, node):
        self.push_scope()
        for gen in node.generators:
            self.visit(gen)
        self.visit(node.key)
        self.visit(node.value)
        self.pop_scope()

    def visit_comprehension(self, node):
        self.visit(node.iter)
        self._define_target(node.target)
        for if_node in node.ifs:
            self.visit(if_node)

    def _define_target(self, target):
        if isinstance(target, ast.Name):
            self.define(target.id)
        elif isinstance(target, (ast.Tuple, ast.List)):
            for elt in target.elts:
                self._define_target(elt)

    def visit_ExceptHandler(self, node):
        if node.name:
            self.define(node.name)
        self.generic_visit(node)

    def visit_Global(self, node):
        for name in node.names:
            self.define(name)
        self.generic_visit(node)

    def visit_Nonlocal(self, node):
        for name in node.names:
            self.define(name)
        self.generic_visit(node)

class PythonASTParser(BaseParser):
    def __init__(self):
        self.tree = None

    def parse(self, code_str: str) -> ast.AST:
        # ast.parse parses the code without executing it, ensuring security.
        self.tree = ast.parse(code_str)
        
        # Run static name checking to identify undefined names
        checker = StaticNameChecker()
        checker.visit(self.tree)
        
        if checker.undefined:
            # Sort by lineno and col_offset to report the first error
            sorted_errs = sorted(list(checker.undefined), key=lambda x: (x[1], x[2]))
            first_err_name, lineno, col = sorted_errs[0]
            
            # Extract line text
            lines = code_str.splitlines()
            line_text = lines[lineno - 1] if 1 <= lineno <= len(lines) else ""
            
            raise StaticAnalysisNameError(
                message=f"NameError: name '{first_err_name}' is not defined",
                lineno=lineno,
                offset=col,
                text=line_text
            )
            
        return self.tree

    def get_root(self) -> ast.AST:
        return self.tree
