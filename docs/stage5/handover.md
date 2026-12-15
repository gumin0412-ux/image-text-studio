# Stage 5 A 세션 인수인계

## 목표와 진행 상태

IMAGE TEXT STUDIO의 기존 이미지 합성, 드래그, JSON 설정, 다운로드 기능을 유지하면서 이미지 제거와 키보드 편집을 추가한다. A는 이미지 제거를 완료했다. B는 키보드 편집을 구현하고 고정 검사 10개를 모두 통과하는지 확인한다.

## 변경 파일과 기술적 결정

- `index.html`에 처음에는 비활성화된 `#removeImage` 버튼을 이미지 업로드 바로 아래에 추가했다.
- `app.js`에서 현재 요청의 이미지가 로드되고 해상도 검사를 통과한 뒤 버튼을 활성화한다. 이미지 제거와 전체 초기화는 `clearImage()`를 공유한다. 요청 번호를 증가시켜 이전 로드 및 오류 콜백이 상태를 덮어쓰지 못하게 하고 이미지와 파일 입력을 비운 뒤 버튼을 비활성화한다. 이미지 제거 시에는 현재 설정 그대로 `draw()`를 호출한다.
- `style.css`에서 비활성 버튼을 구분하고 활성 버튼에만 호버 효과를 적용했다.
- `docs/stage5/a-results.json`에 고정 검사 원본 결과를 저장하고 `docs/stage5/handover.md`에 인수인계를 기록했다.

## 실제 검사 결과

A 실행 결과는 10개 중 8개 PASS, 2개 FAIL이다.

| ID | 결과 | 확인 내용 |
| --- | --- | --- |
| S5-01 | PASS | 800×600 캔버스, 초기 텍스트, 페이지 오류 없음 |
| S5-02 | PASS | 텍스트와 크기 변경 후 캔버스 출력 변경 |
| S5-03 | PASS | PNG 업로드 후 픽셀 확인 |
| S5-04 | PASS | JSON에서 텍스트, 크기, 위치 복원 |
| S5-05 | PASS | 잘못된 JSON 안내 및 기존 텍스트 유지 |
| S5-06 | PASS | 다운로드 PNG 서명 및 800×600 크기 확인 |
| S5-07 | PASS | 제거 후 배경 픽셀 복원 및 텍스트 유지 |
| S5-08 | PASS | 버튼 비활성 → 활성 → 비활성 확인 |
| S5-09 | FAIL | 포커스 호출 후 캔버스가 활성 요소가 아님 |
| S5-10 | FAIL | Shift 이동 후 X가 기대값 410 대신 400에 머물러 이후 경계 검사는 실행되지 않음 |

별도 Chromium 검사에서 교체 업로드 직후 이미지를 제거하고 뒤늦은 load 이벤트까지 기다렸다. 업로드 전과 편집 설정 및 캔버스 출력이 같았고 제거 상태와 버튼 비활성화가 유지됐다. 같은 파일 재업로드와 전체 초기화 후 버튼 및 기본 설정 복원도 확인했다. JPG 다운로드와 드래그는 이번에 별도로 검사하지 않았다.

## 환경과 실행 명령

Windows PowerShell, Node.js v26.14.0, Playwright headless Chromium을 사용했다. 검사기는 `%LOCALAPPDATA%\stage5-tools\node_modules\playwright`를 사용하고 로컬 index.html을 직접 연다. 저장소 루트에서 실행한다.

A에서 실행한 명령은 `node docs/stage5/checks.cjs docs/stage5/a-results.json`이다. B에서는 A 결과를 덮어쓰지 않는다.

## B에서 남은 작업과 주의사항

1. 이 문서와 task-plan.md, fixed-checks.json, 현재 index.html 및 app.js를 확인한다. A의 이미지 제거와 기존 포인터 드래그를 유지한다.
2. 캔버스에 키보드 포커스를 허용하고 포커스 중 방향키로 1픽셀, Shift와 함께 10픽셀 이동하도록 구현한다. 텍스트 입력과 슬라이더 키 조작에 간섭하지 않도록 한다.
3. posX는 0~800, posY는 0~600으로 제한하고 변경 후 draw()로 미리보기를 갱신한다. 네 방향과 경계, 실제 출력 변경을 확인한다.
4. `node docs/stage5/checks.cjs docs/stage5/b-results.json`을 실행해 전체 결과를 확인한다. 인수인계 활용 내용, 재개 작업, 변경 파일, 검사 결과와 남은 문제를 docs/stage5/resume-report.md에 기록한다.

고정 검사와 기준은 변경하지 않는다. A 종료 시 fixed-hashes.json에 명시된 파일 5개의 SHA-256이 모두 일치했다. 확인하지 않은 항목은 PASS로 기록하지 않는다. Git commit과 push는 외부 실행기가 담당한다.
