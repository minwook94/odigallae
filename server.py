"""어디갈래 자체 호스팅용 FastAPI. 실행은 README.md 참조."""
import asyncio
import os
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

KST = timezone(timedelta(hours=9))
DIST = Path(__file__).resolve().parent / 'dist'
KEY = os.getenv("SEOUL_API_KEY", "").strip()
BASE = "http://openapi.seoul.go.kr:8088"
LEVEL = {"여유": 0, "보통": 1, "약간 붐빔": 2, "붐빔": 3}
# 서울 열린데이터광장 OA-21285, 서울시 주요 121장소 목록
AREAS = [
    (105, "여의도한강공원"), (68, "성수카페거리"), (101, "서울숲공원"),
    (66, "북촌한옥마을"), (91, "남산공원"), (7, "홍대 관광특구"),
    (9, "광화문·덕수궁"), (73, "연남동"), (95, "반포한강공원"),
    (83, "DDP(동대문디자인플라자)"), (116, "익선동"), (120, "잠실롯데타워·석촌호수")
]
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
lock = asyncio.Lock()
cache = {}
expires = 0.0


def parse(data, code, name, now):
    row = data["SeoulRtd.citydata_ppltn"][0]
    if row["AREA_CD"] != code or row.get("REPLACE_YN") == "Y":
        return None
    def stamp(value):
        return datetime.strptime(value, "%Y-%m-%d %H:%M").replace(tzinfo=KST)
    observed = stamp(row["PPLTN_TIME"])
    if not timedelta(0) <= now - observed <= timedelta(minutes=75):
        return None
    forecast = []
    for item in row.get("FCST_PPLTN") or []:
        if not isinstance(item, dict) or item.get("FCST_CONGEST_LVL") not in LEVEL:
            continue
        when = stamp(item["FCST_TIME"])
        if now < when <= now + timedelta(hours=12):
            forecast.append([when.strftime("%H"), LEVEL[item["FCST_CONGEST_LVL"]]])
    return dict(time=observed.strftime("%m/%d %H:%M"), area=name,
                level=LEVEL[row["AREA_CONGEST_LVL"]], forecast=forecast[:12])


async def one(client, number, name):
    if KEY == "sample" and number != 9:
        return None
    code = f"POI{number:03d}"
    try:
        url = f"{BASE}/{KEY}/json/citydata_ppltn/1/1/{code}"
        r = await asyncio.wait_for(client.get(url), timeout=10)
        r.raise_for_status()
        return parse(r.json(), code, name, datetime.now(KST))
    except (httpx.HTTPError, ValueError, TypeError, IndexError, KeyError, asyncio.TimeoutError):
        return None


@app.get("/api/crowds")
async def crowds():
    global cache, expires
    if not re.fullmatch(r"[A-Za-z0-9]{1,128}", KEY):
        return {}
    async with lock:
        if time.monotonic() >= expires:
            async with httpx.AsyncClient(timeout=8, follow_redirects=False) as client:
                results = await asyncio.gather(*(one(client, *a) for a in AREAS))
            cache = {i: entry for i, entry in enumerate(results) if entry is not None}
            expires = time.monotonic() + 600
        return cache


@app.get("/", response_class=HTMLResponse)
@app.get("/index.html", response_class=HTMLResponse)
async def home():
    src = (DIST / "index.html").read_text(encoding="utf-8")
    return src.replace("</head>", "<script>window.SEOUL_API=true</script></head>")


app.mount("/", StaticFiles(directory=DIST))

