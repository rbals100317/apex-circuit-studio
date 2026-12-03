# APEX Circuit Studio · R1

PC 브라우저용 3D 서킷 주행 게임. 원본 v46의 주행·손상·피트 시스템에 새 로비와 그래픽 기반을 통합했습니다.

## 실행

WebGL 2를 지원하고 그래픽 가속이 켜진 Chrome, Edge, Firefox가 필요합니다. 파일을 더블클릭하는 대신 HTTP로 실행하세요.

```sh
npm run serve
# http://localhost:8080
```

빌드, 외부 CDN, API 키가 필요 없습니다. Three.js와 음원을 포함한 실행 파일은 모두 `dist/` 안에 있습니다. 설정과 개인 기록은 브라우저에 저장됩니다.

## 포함 기능

- 20종 차량: Formula, IndyCar, Formula E, 6종 프로토타입, 9종 GT3, AETHER, Custom GT
- 야스마리나, 몬차, 노르트슐라이페, 싱가포르, 실버스톤, 레드불링, 스파 기반 트랙과 자체 트랙 3개
- 서킷 에디터, 고저차, JSON 가져오기·내보내기
- 최대 39명 AI, 날씨, 피트, 손상·부품 분리, 콕핏, 무전, 개인 기록
- R1: 실시간 3D 차고, 연속 곡면 패널, 새 로프트·익형 커널, 노면 재질, 구름·햇빛·환경반사, 인스턴스 나뭇잎
- Performance에서는 AI가 가벼운 모델을 사용하며, 플레이어의 상세 모델은 유지됩니다.

실차와 서킷은 직접 제작한 근사 게임 모델입니다. 제조사 CAD, 레이저 스캔, 실측 물리 시뮬레이터가 아닙니다. 상세 범위는 `dist/CIRCUITS.md`, `dist/VEHICLES.md`, `dist/TELEMETRY.md`에 있습니다.

## 조작

| 키 | 기능 |
|---|---|
| W / S | 가속 / 브레이크 |
| A / D | 조향 |
| C | 추적 / 콕핏 / 상공 |
| 화살표 | 둘러보기 |
| P / T | 피트 요청 / 견인 |
| R | 체크포인트 복귀 |
| Q | 무전 메뉴 |
| E | 지원 차량 어택 |
| Escape | 일시정지 |

## GitHub Pages

`main`에 푸시하면 `.github/workflows/pages.yml`이 검사 후 `dist/`를 배포합니다. 저장소 **Settings → Pages → Source → GitHub Actions**로 설정하세요. 모든 실행 경로가 상대 경로여서 프로젝트 Pages 경로를 지원합니다.

## 검증

```sh
npm run check
npm test
```

`docs/QA-R1.md`에 검사 범위와 검증 환경의 제한을 기록했습니다. 역사적인 v46 이전 회귀 테스트도 보존했지만, 삭제된 관제 모드 등을 가정하는 과거 검사는 현재 릴리스 테스트 명령에 포함하지 않습니다.

## 출처

게임용 모델과 그래픽은 절차적으로 생성됩니다. `dist/assets/` 정지 화면은 실제 게임 메시의 오프라인 렌더입니다. Three.js는 MIT 라이선스입니다. 녹음 음원의 출처와 조건은 `dist/audio/CREDITS.md`를 참고하세요. 자동차·서킷 명칭은 해당 권리자의 자산이며 공식 제휴를 의미하지 않습니다.
