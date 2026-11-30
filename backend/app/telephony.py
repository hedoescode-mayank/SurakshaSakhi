"""Real telephony (Twilio PSTN + TwiML) and Companion Smartphone WebSocket hub."""

from __future__ import annotations

from collections import defaultdict
from typing import Any
from xml.sax.saxutils import escape

import httpx
from fastapi import WebSocket

from .config import get_settings


class HandsetHub:
    """Broadcasts real-time drill call events between dashboard and companion smartphone."""

    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, session_code: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[session_code].add(websocket)

    def disconnect(self, session_code: str, websocket: WebSocket) -> None:
        peers = self._connections.get(session_code)
        if peers:
            peers.discard(websocket)
            if not peers:
                self._connections.pop(session_code, None)

    def connected_count(self, session_code: str) -> int:
        return len(self._connections.get(session_code, set()))

    async def broadcast(self, session_code: str, payload: dict[str, Any]) -> None:
        peers = list(self._connections.get(session_code, set()))
        dead: list[WebSocket] = []
        for ws in peers:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(session_code, ws)


handset_hub = HandsetHub()


def build_twiml_gather(
    spoken_text: str,
    gather_action_url: str,
    language: str = "hinglish",
    end_call: bool = False,
) -> str:
    """Build valid TwiML XML for live Twilio PSTN drill calls."""
    voice_lang = "en-IN" if language == "en" else "hi-IN"
    safe_text = escape(spoken_text)
    safe_action = escape(gather_action_url)

    if end_call:
        return (
            '<?xml version="1.0" encoding="UTF-8"?>'
            "<Response>"
            f'<Say language="{voice_lang}">{safe_text}</Say>'
            "<Hangup/>"
            "</Response>"
        )

    return (
        '<?xml version="1.0" encoding="UTF-8"?>'
        "<Response>"
        f'<Gather input="speech" action="{safe_action}" method="POST" '
        f'language="{voice_lang}" speechTimeout="auto" timeout="7">'
        f'<Say language="{voice_lang}">{safe_text}</Say>'
        "</Gather>"
        f'<Say language="{voice_lang}">'
        "Humein aapki aawaz sunai nahi di. Yeh SurakshaSakhi ki practice call thi — "
        "kripya kabhi bhi anjaan caller ko OTP na dein."
        "</Say>"
        "<Hangup/>"
        "</Response>"
    )


async def initiate_twilio_call(to_phone: str, drill_id: str) -> dict[str, Any]:
    """Place a real outbound PSTN drill phone call using Twilio REST API if keys are configured."""
    settings = get_settings()
    if not settings.twilio_configured:
        return {
            "placed": False,
            "configured": False,
            "message": (
                "Twilio key not set — add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, "
                "TWILIO_PHONE_NUMBER, and PUBLIC_BASE_URL in .env to place real PSTN calls. "
                "Use Companion Smartphone Handset or Live Browser Call right now with zero keys!"
            ),
        }

    twiml_url = f"{settings.public_base_url}/api/telephony/twiml/{drill_id}"
    endpoint = f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}/Calls.json"

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                endpoint,
                auth=(settings.twilio_account_sid, settings.twilio_auth_token),
                data={
                    "To": to_phone,
                    "From": settings.twilio_phone_number,
                    "Url": twiml_url,
                    "Method": "POST",
                },
            )
        if resp.status_code in (200, 201):
            data = resp.json()
            return {
                "placed": True,
                "configured": True,
                "call_sid": data.get("sid", ""),
                "status": data.get("status", "queued"),
                "message": f"Real PSTN drill call initiated to {to_phone}.",
            }
        return {
            "placed": False,
            "configured": True,
            "message": f"Twilio rejected call request ({resp.status_code}): {resp.text[:240]}",
        }
    except Exception as exc:
        return {
            "placed": False,
            "configured": True,
            "message": f"Could not reach Twilio API: {exc}",
        }
