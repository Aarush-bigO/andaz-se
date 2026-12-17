from __future__ import annotations

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_DIR / "data"
UPLOADS_DIR = BACKEND_DIR / "uploads"
FRAMES_DIR = BACKEND_DIR / "frames"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    model_provider: str = "anthropic"  # bedrock | anthropic | openai
    anthropic_api_key: str = ""
    anthropic_model_id: str = "claude-sonnet-4-20250514"

    openai_api_key: str = ""
    openai_model_id: str = "gpt-4o"

    aws_region: str = "ap-south-1"
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    s3_bucket_name: str = ""
    bedrock_model_id: str = "anthropic.claude-3-5-sonnet-20241022-v2:0"

    @property
    def has_aws_s3(self) -> bool:
        return bool(self.aws_access_key_id and self.aws_secret_access_key and self.s3_bucket_name)

    @property
    def has_aws_bedrock(self) -> bool:
        return bool(self.aws_access_key_id and self.aws_secret_access_key)

    @property
    def active_llm_provider(self) -> str | None:
        pref = self.model_provider.lower().strip()
        if pref == "bedrock" and self.has_aws_bedrock:
            return "bedrock"
        if pref == "anthropic" and self.anthropic_api_key:
            return "anthropic"
        if pref == "openai" and self.openai_api_key:
            return "openai"
        if self.anthropic_api_key:
            return "anthropic"
        if self.openai_api_key:
            return "openai"
        if self.has_aws_bedrock:
            return "bedrock"
        return None


settings = Settings()

for directory in (DATA_DIR, UPLOADS_DIR, FRAMES_DIR):
    directory.mkdir(parents=True, exist_ok=True)
