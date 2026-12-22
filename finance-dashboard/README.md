# 금융상품 현황 대시보드

적금, 예금, 대출, 신용카드 상품 17개의 현황을 보여 주는 단일 페이지 대시보드입니다.
React, TypeScript, Vite, [Cloudscape Design System](https://cloudscape.design)으로 만들었습니다.

## 기능

- 요약 지표 5종: 전체 상품 수, 상품유형 수, 전체 가입자 수, 평균 월납입액, 대상 고객군 수
- 상품유형별 상품 수 막대 차트
- 상품 목록 표 (가입자 수 기준 정렬)
- 상품유형 필터 (전체, 적금, 예금, 대출, 신용카드). 선택한 유형에 맞춰 요약 지표와 표가 갱신됩니다.

상품 데이터는 `src/data/plans.ts`에 있습니다. 서버나 API 호출 없이 정적 데이터를 사용합니다.

## 시작하기

Node.js와 npm이 필요합니다.

```bash
npm install
npm run dev
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 타입 검사 후 `dist/`에 정적 파일 생성 |
| `npm run preview` | 빌드 결과를 로컬에서 확인 |
| `npm run lint` | Oxlint 실행 |

## 프로젝트 구조

```
src/
  App.tsx          대시보드 화면
  main.tsx         진입점
  data/plans.ts    상품 데이터
web-function/      빌드 결과를 서비스하는 Express 서버 (AWS Lambda 웹 함수용)
deploy-log.md      배포 기록
```

## 배포

`npm run build`가 만드는 `dist/`는 정적 파일이라 어떤 정적 호스팅에도 올릴 수 있습니다.

임시 배포 예시 (Netlify 계정 불필요, 60분 안에 claim하지 않으면 삭제됨):

```bash
npm run build
npx -y netlify-cli deploy --dir=dist --no-build --allow-anonymous
```

`web-function/`은 `public/`의 빌드 결과를 Express로 서비스합니다. 포트는 `AWS_LAMBDA_HTTP_ENDPOINT` 환경 변수로 정하고, 없으면 `0.0.0.0:3000`을 사용합니다.
