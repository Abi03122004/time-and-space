from app.parsers.base import BaseParser

class TreeSitterParserPlaceholder(BaseParser):
    def __init__(self, language: str):
        self.language = language
        self.tree = None

    def parse(self, code_str: str) -> None:
        raise NotImplementedError(
            f"Tree-sitter parser for {self.language} is planned on the future roadmap. "
            "Please use the Python AST parser for Phase 2."
        )

    def get_root(self) -> None:
        return None
