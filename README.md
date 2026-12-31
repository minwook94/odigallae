# 어디갈래?

서울 나들이 12곳을 탐색하고 관심 장소를 저장하는 웹앱입니다. 장소별로 세 지점을 순서대로 엮었습니다. 코스 뽑기는 사용자가 선택한 조건에 따라 각 코스의 점수를 산정합니다. 예산은 활동별 지출 계획이며 실제 가격이나 운영 여부를 확인하지 않습니다. 교통수단은 출발 지점 접근 방식에 반영하며, 도착 후에는 도보 이동을 가정합니다.

## 실행하기

Python 3.11 이상 환경에서 압축을 풀고 해당 디렉터리에서 실행하세요.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
SEOUL_API_KEY=sample python -m uvicorn server:app --host 127.0.0.1 --port 8000
```

[로컬 웹앱](http://127.0.0.1:8000)을 열고 ‘경복궁·광화문’을 선택하면 서울시 샘플키로 조회되는 광화문·덕수궁 일대의 현황과 제공되는 시간대의 예측치를 볼 수 있습니다. [응답 확인](http://127.0.0.1:8000/api/crowds)에서 6번 항목을 확인하세요. 키가 없거나 응답이 유효하지 않으면 예시를 표시합니다. 전체 12곳을 조회할 때는 아래 내용을 확인한 뒤 환경변수 SEOUL_API_KEY에 본인이 발급받은 키를 설정하고 위 명령에서 SEOUL_API_KEY=sample 부분만 제거하세요.

## 데이터와 배포

- [서울시 실시간 인구데이터](https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do)에서 인증키를 신청합니다. [주요 장소 목록](https://data.seoul.go.kr/dataList/OA-21285/A/1/datasetView.do)에 맞춘 POI 코드를 사용합니다. 지도 핀과 통계 영역은 서로 다릅니다.
- 서울시 문서에 안내된 API는 HTTP 8088 포트로 호출하며 경로에 키가 포함됩니다. 전송 구간에서 키가 평문으로 노출될 수 있습니다. 서버에서만 호출하며 프록시나 HTTP 디버그 로그에 URL을 기록하지 마세요. 운영 전 [서울시 안내](https://data.seoul.go.kr/together/notice/inquireView.do?bbsCd=10003&ditcCd=QNA01&seq=1d2186fcde0d53cbbb2814bec743624a)를 확인하세요.
- 요청 시점에 FastAPI가 갱신하고 프로세스별로 10분간 캐시합니다. 대체값, 75분보다 오래된 관측, 실패한 장소는 예시로 표시됩니다. 서버 프로세스를 늘리면 호출 수도 증가합니다.
- dist만 정적으로 제공하면 혼잡도는 모두 예시입니다. 날씨는 브라우저가 Open-Meteo에서 조회하며 15분마다 갱신합니다. 저장함은 브라우저 로컬 저장소를 사용합니다.
- [Open-Meteo](https://open-meteo.com/en/pricing) 무료 API는 비상업용입니다. 광고 등 수익화 전에 상업용 계약과 키 관리 방식을 준비하세요. [OpenStreetMap 지도 이용 정책](https://operations.osmfoundation.org/policies/tiles/)을 확인하고 트래픽이 커지면 적절한 타일 공급자를 선택하세요.
- dist/data.js에서 장소 순서와 내용을 바꿀 때 server.py의 AREAS 순서도 맞춰 주세요. 프론트는 별도 빌드 없이 실행합니다. Pretendard, Leaflet, Lucide 라이선스는 dist/vendor에 포함되어 있습니다.

## 사진 및 지도

© 2026 어디갈래? · 제작 토리

각 사진의 촬영자, 원본 링크 및 라이선스는 dist/photos.js와 사이트 하단의 사진 출처에서 확인할 수 있습니다. 사진은 원본의 사용 조건을 유지하며 웹 표시용으로 파일 형식 및 크기를 조정했습니다.

장소별 링크는 카카오맵에서 열립니다. 내장 지도는 기본적으로 OpenStreetMap입니다. 도메인 확정 후 카카오디벨로퍼스에서 카카오맵 사용을 켜고 JavaScript SDK 도메인에 실제 사이트 주소를 등록하세요. 먼저 하단의 데이터 출처 및 안내에서 카카오맵 연결 설정을 열고 웹용 JavaScript 키를 이 브라우저에서 시험할 수 있습니다. 전체 사이트에 적용하려면 dist/map-provider.js의 siteKakaoKey에 도메인을 제한한 공개 JavaScript 키만 지정하고 재배포합니다. 어드민 키, REST API 키 및 시크릿을 넣지 마세요.
