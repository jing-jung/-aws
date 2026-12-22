---
name: dashboard-release
description: 금융상품 대시보드(finance-dashboard)를 만들고 빌드해 AWS Lambda Web Function으로 배포하고, 배포가 잘 됐는지 확인하는 레시피. "대시보드 배포", "다시 올려 줘", "배포 확인" 요청에 적용.
---

# 금융상품 대시보드 배포 레시피

명령은 Kiro가 실행하고 사용자는 허용 창에서 Allow만 누른다. 요청에 "확인"이 있으면 "배포 확인"만 한다. 그 밖에는 "만들기"와 "웹 서버"(둘 다 필요할 때만), "배포"를 차례로 한다.

## 지킬 것

- 배포는 aws lambda-web deploy 로만 한다. 리전은 us-east-1 이고 함수 이름은 finance-dashboard- 뒤에 이 PC의 컴퓨터 이름을 소문자로 붙인 것이다. 이 이름이 아닌 함수는 만들거나 고치거나 지우지 않는다.
- aws configure, 액세스 키 등록, npm install -g, 파일 삭제 명령은 실행하지 않는다.
- 데이터는 src/data/plans.ts 배열에만 있다. 배포하면서 데이터나 화면 코드를 고치지 않는다.
- 개발 서버(npm run dev)는 켜거나 끄지 않는다.
- Chat 보고에는 이모지나 체크 기호를 쓰지 않고 "통과", "실패" 같은 글자로 쓴다.

## 만들기 (package.json 이 없을 때만)

1. npx -y create-vite@latest . --template react-ts --no-interactive 로 프로젝트를 만들고 @cloudscape-design/components 와 @cloudscape-design/global-styles 를 설치한다. 진입점에서 @cloudscape-design/global-styles/index.css 를 import 한다.
2. 상품 데이터를 사용자에게 받아 src/data/plans.ts 배열에 넣는다. 열 이름은 plan_id, plan_name, network_type, monthly_fee, interest_rate, limit_amount, term_months, target_segment, subscriber_count 그대로 쓴다.
3. 화면은 Cloudscape 부품으로 만든다. TopNavigation 제목 "금융상품 현황", 지표 타일 다섯 개(전체 상품 수, 상품유형 수, 전체 가입자 수, 평균 월납입액, 대상 고객군 수), 상품유형별 상품 수 BarChart, 유형 필터(전체, 적금, 예금, 대출, 신용카드)와 함께 바뀌는 상품 목록 Table(유형 배지는 적금 녹색, 예금 파랑, 대출 주황, 신용카드 회색, 가입자 수 정렬).

## 웹 서버 (web-function/index.js 가 없을 때만)

1. web-function 폴더에 package.json("type": "module", dependencies 는 express 하나)과 index.js 를 만든다.
2. index.js 는 Express 서버다. 같은 폴더의 public 을 express.static 으로 내보내고, 그 밖의 주소는 '/*splat' 경로 규칙으로 public/index.html 을 돌려준다. 듣는 주소는 환경 변수 AWS_LAMBDA_HTTP_ENDPOINT(호스트:포트)를 나눠 쓰고, 없으면 0.0.0.0:3000 이다.
3. web-function 폴더에서 npm install --omit=dev 를 실행한다.

## 배포

1. src/data/plans.ts 의 상품 수와 가입자 수 합계를 센다.
2. npm run build -- --outDir web-function/public 을 실행하고 web-function/public/index.html 이 생겼는지 본다. 실패하면 오류를 고쳐 다시 빌드한다.
3. 아래 PowerShell 명령을 그대로 실행한다.
   $name = "finance-dashboard-" + $env:COMPUTERNAME.ToLower(); aws lambda-web deploy --name $name --code web-function --create --auth-type ApplicationManaged --region us-east-1 --output json --no-cli-pager
4. 결과의 endpointUrl 이 대시보드 주소다. 다시 배포해도 주소는 바뀌지 않는다.
5. 프로젝트 맨 위 deploy-log.md 의 표 맨 아래에 한 줄을 더한다. 파일이 없으면 만든다. 열은 배포 시각, 주소, 상품 수, 가입자 합계, 리비전(결과의 revisionId, 없으면 "첫 배포")이다. 시각은 이 PC의 현재 시각으로 쓴다.
6. Chat에는 주소, 상품 수, 가입자 합계, 리비전만 보고한다.

## 배포 확인

1. deploy-log.md 마지막 줄의 주소, web-function/public/index.html 의 assets/ 자바스크립트 파일 이름, plans.ts 마지막 상품의 plan_name 을 읽는다.
2. 아래 3~5는 PowerShell 명령 하나로 모아 한 번에 실행한다. 맨 앞에 $ProgressPreference = "SilentlyContinue" 를 두고, Invoke-WebRequest 에는 늘 -UseBasicParsing 을 붙인다.
3. 주소를 열어 응답 코드를 본다. 200 이면 사이트가 살아 있는 것이다.
4. 받은 index.html 의 assets/ 자바스크립트 파일 이름이 로컬과 같은지 본다. 같으면 마지막 빌드가 올라간 것이다.
5. 그 자바스크립트 파일을 받아 마지막 상품의 plan_name 이 들어 있는지 본다.
6. Chat에 표 하나로 보고한다. 행은 사이트 응답, 최신 빌드 일치, 마지막 상품 포함이다. 하나라도 실패면 원인 한 줄과 할 일 한 줄을 덧붙인다. 확인하면서 파일을 만들거나 고치지 않는다.