"""DeepL translation for English selections. None delegates to the existing tutor."""

import asyncio
import logging
import re

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


async def translate_selection(text: str, context: str) -> str | None:
    key = settings.DEEPL_API_KEY.get_secret_value().strip()
    if not key:
        return None

    host = "api-free.deepl.com" if key.endswith(":fx") else "api.deepl.com"
    payload = {"text": [text], "source_lang": "EN", "target_lang": "RU"}
    if context.strip() and context.strip() != text:
        payload["context"] = context.strip()

    try:
        async with asyncio.timeout(6), httpx.AsyncClient(timeout=5) as client:
            response = await client.post(
                f"https://{host}/v2/translate",
                headers={"Authorization": f"DeepL-Auth-Key {key}"},
                json=payload,
            )
            response.raise_for_status()
            result = response.json()["translations"][0]["text"]
        if not isinstance(result, str) or not result.strip():
            raise ValueError("Empty translation")
        if re.findall(r"_{2,}", text) != re.findall(r"_{2,}", result):
            raise ValueError("Changed exercise blanks")
        return result.strip()
    except httpx.HTTPStatusError as exc:
        logger.warning("DeepL HTTP %d, using tutor", exc.response.status_code)
    except (TimeoutError, httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
        logger.warning("DeepL unavailable (%s), using tutor", type(exc).__name__)
    return None
