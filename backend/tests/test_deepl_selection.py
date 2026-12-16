from unittest.mock import AsyncMock, patch

import httpx
import pytest
from pydantic import SecretStr

from app.core.config import settings
from app.schemas.lessons import SelectionTranslationResponse
from app.services.deepl import translate_selection
from tests.test_lessons_router import _create_lesson_with_plan


@pytest.mark.parametrize("suffix,host", [(":fx", "api-free.deepl.com"), ("", "api.deepl.com")])
async def test_context_is_separate_and_key_only_in_header(monkeypatch, suffix, host):
    monkeypatch.setattr(settings, "DEEPL_API_KEY", SecretStr("test" + suffix))
    response = httpx.Response(
        200, json={"translations": [{"text": "берег"}]}, request=httpx.Request("POST", "https://test")
    )
    with patch("httpx.AsyncClient.post", return_value=response) as post:
        assert await translate_selection("bank", "river bank") == "берег"
        post.assert_awaited_once_with(
            f"https://{host}/v2/translate",
            headers={"Authorization": "DeepL-Auth-Key test" + suffix},
            json={"source_lang": "EN", "target_lang": "RU", "text": ["bank"], "context": "river bank"},
        )


@pytest.mark.parametrize("status,text", [(456, ""), (429, ""), (200, "Я студент."), (200, "  ")])
async def test_invalid_result_or_quota(monkeypatch, status, text):
    monkeypatch.setattr(settings, "DEEPL_API_KEY", SecretStr("test"))
    response = httpx.Response(
        status, json={"translations": [{"text": text}]}, request=httpx.Request("POST", "https://test")
    )
    with patch("httpx.AsyncClient.post", return_value=response):
        assert await translate_selection("I ___ a student.", "") is None


async def test_optional_key_and_timeout(monkeypatch):
    monkeypatch.setattr(settings, "DEEPL_API_KEY", SecretStr(""))
    with patch("httpx.AsyncClient.post", side_effect=httpx.ReadTimeout("timeout")) as post:
        assert await translate_selection("hello", "") is None
        post.assert_not_awaited()
        monkeypatch.setattr(settings, "DEEPL_API_KEY", SecretStr("test"))
        assert await translate_selection("hello", "") is None
        post.assert_awaited_once()


@pytest.mark.parametrize("translated", ["берег", None])
async def test_lesson_uses_tutor_only_as_fallback(client, test_user, db_session, translated):
    user, headers = test_user
    lesson = await _create_lesson_with_plan(db_session, user.id)
    tutor = AsyncMock(return_value=SelectionTranslationResponse(translation="берег реки"))
    with (
        patch("app.routers.lessons.translate_selection", return_value=translated) as deepl,
        patch("app.routers.lessons.llm_adapter.structured_output", tutor),
    ):
        result = await client.post(
            f"/api/lessons/{lesson.id}/selection-translation", headers=headers,
            json={"text": "bank", "context": "river bank"},
        )
    assert result.status_code == 200
    assert result.json() == {"translation": translated or "берег реки"}
    deepl.assert_awaited_once_with("bank", "river bank")
    assert tutor.await_count == int(translated is None)
