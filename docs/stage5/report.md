# 5단계 AI 세션 간 컨텍스트 인수인계와 작업 재개 검증

## 프로젝트
IMAGE TEXT STUDIO
Repository: https://github.com/gumin0412-ux/image-text-studio
Service: https://image-text-studio-a9cc.vercel.app

## 고정 작업 조건
- AI A: gpt-6.3-astra
- AI B: gpt-6.2-sol
- 동일 시간 상한: 20분
- 동일 요청 상한: 1회
- 동일 최초 요청: common-request.txt
- 고정 검사: S5-01~S5-10
- 고정 파일 SHA256 일치

## AI A 작업 기록
Session ID: 01a27723-8388-7e13-baac-958438f229f9
Start: 2026-12-15T09:39:02.4280496+09:00
End: 2026-12-15T09:40:30.0175900+09:00
Elapsed seconds: 87.59
Requests: 1
Start commit: https://github.com/gumin0412-ux/image-text-studio/commit/68bf084766f18d15acbd18b9598e951160ffad8e
End commit: https://github.com/gumin0412-ux/image-text-studio/commit/d073531266bf9f4f060e3a6e1855a8afef5a28af

## AI B 작업 기록
Session ID: 01a2772a-35f6-7730-8c32-882ca6e11f37
Start: 2026-12-15T09:46:23.6856691+09:00
End: 2026-12-15T09:48:12.5311699+09:00
Elapsed seconds: 108.85
Requests: 1
Start commit: https://github.com/gumin0412-ux/image-text-studio/commit/d073531266bf9f4f060e3a6e1855a8afef5a28af
End commit: https://github.com/gumin0412-ux/image-text-studio/commit/63177bb4424b2ebc0367223535f083ecbdd4aad6

## 동일 고정 검사 결과 비교

| 검사 ID | 검증 항목 | Baseline | A | B |
|---|---|---|---|---|
| S5-01 | 기존 화면 및 캔버스 | PASS | PASS | PASS |
| S5-02 | 텍스트 실시간 합성 | PASS | PASS | PASS |
| S5-03 | PNG 이미지 업로드 | PASS | PASS | PASS |
| S5-04 | JSON 설정 불러오기 | PASS | PASS | PASS |
| S5-05 | 잘못된 JSON 처리 | PASS | PASS | PASS |
| S5-06 | PNG 다운로드 내용 검증 | PASS | PASS | PASS |
| S5-07 | 이미지만 제거 | FAIL | PASS | PASS |
| S5-08 | 이미지 제거 버튼 상태 | FAIL | PASS | PASS |
| S5-09 | 키보드 텍스트 이동 | FAIL | FAIL | PASS |
| S5-10 | 키보드 빠른 이동 및 경계 제한 | FAIL | FAIL | PASS |

## 최종 결과
Baseline: 6 PASS / 4 FAIL
AI A: 8 PASS / 2 FAIL
AI B: 10 PASS / 0 FAIL

A와 B는 서로 다른 세션에서 동일한 요청과 고정 검사로 작업했다.
A 작업과 B 작업의 범위가 다르므로 이 결과만으로 모델 성능의 우열을 판단하지 않는다.

## 미해결 검사
- 고정 검사 범위에서 미해결 검사 없음.

## 증거 파일
- [고정 검사](fixed-checks.json)
- [동일 최초 요청](common-request.txt)
- [고정 조건](limits.json)
- [SHA256 검증](fixed-hashes.json)
- [A 인수인계 문서](handover.md)
- [B 작업 재개 보고서](resume-report.md)
- [A 세션 기록](session-a.json)
- [B 세션 기록](session-b.json)
- [사전 검사 결과](baseline-results.json)
- [A 검사 결과](a-results.json)
- [B 검사 결과](b-results.json)
