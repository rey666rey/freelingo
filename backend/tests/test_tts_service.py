from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

import pytest

from app.services.tts_service import OpenAITTSService


@pytest.mark.asyncio
async def test_openrouter_tts_uses_custom_endpoint_and_supported_voice(monkeypatch) -> None:
    create = AsyncMock(return_value=SimpleNamespace(content=b"mp3"))
    client = SimpleNamespace(audio=SimpleNamespace(speech=SimpleNamespace(create=create)))
    client_factory = Mock(return_value=client)
    monkeypatch.setattr("app.services.tts_service.openai.AsyncOpenAI", client_factory)
    service = OpenAITTSService(
        api_key="test-key",
        model="x-ai/grok-voice-tts-1.0",
        voice="eve",
        base_url="https://openrouter.ai/api/v1",
        allowed_voices=frozenset({"eve", "ara"}),
    )

    audio = await service.synthesize("Привет, hello!", voice="nova")

    assert audio == b"mp3"
    client_factory.assert_called_once_with(
        api_key="test-key",
        base_url="https://openrouter.ai/api/v1",
    )
    create.assert_awaited_once()
    assert create.await_args.kwargs["model"] == "x-ai/grok-voice-tts-1.0"
    assert create.await_args.kwargs["voice"] == "eve"
    assert create.await_args.kwargs["input"] == "Привет, hello!"
