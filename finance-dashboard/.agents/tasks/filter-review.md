# 상품유형 필터, 다섯 번째 지표 타일, 가입자 수 정렬

이 변경은 상품 목록 위에 상품유형 SegmentedControl을 추가하고, 지표 타일을 필터된 행 기준으로 다시 계산하게 하고, "대상 고객군 수" 타일을 더하고, 가입자 수 열에 숫자 정렬을 붙인다. `src/App.tsx`만 바뀌었다. 필터 상태와 정렬 상태는 컨트롤드로 `App`에 있고, 정렬은 필터된 행 위에 적용된다. 막대 차트는 전체 `plans`에서 만들어져 필터와 무관하다.

Watch for: 차단 사항 없음. 프로젝트가 git 저장소가 아니라서 diff로 "다른 파일 무변경"을 확인할 수 없다 (likely 문제 없음: `plans.ts`와 `main.tsx`를 직접 읽어 내용이 온전함을 확인했다). 표의 빈 상태는 현재 데이터로 도달할 수 없어 런타임 검증이 없다.

**Verdict**: APPROVED

## High-level view

필터와 지표는 한 곳(`filtered`)에서 파생된다. 네 개의 기존 타일과 새 고객군 타일이 모두 `filtered`로 계산되고, 빈 집합에서는 평균 월납입액이 0으로 가드된다. 차트는 `plans` 전체를 쓰므로 필터와 독립이다.

정렬은 `sortingColumn`/`sortingDescending`/`onSortingChange`로 컨트롤드이고, 가입자 수 열만 `sortingField`와 `Number()` 비교기를 가진다. 정렬된 배열은 `filtered`의 복사본이라 원본 데이터가 변하지 않는다.

<details>
<summary>Issues (2)</summary>

1. **빈 상태 미검증 (possible)** — `empty` 속성은 있으나 현재 데이터에서는 어떤 필터도 0건이 되지 않아 렌더링을 확인하지 못했다. API 연동 시 확인한다.
2. **git 저장소 아님 (confirmed)** — diff로 변경 범위를 증명할 수 없다. 이후 변경을 추적하려면 `git init`과 초기 커밋을 고려한다.

</details>

<details>
<summary>Details</summary>

## 필터 위치와 지표 재계산

`SegmentedControl`은 "상품 목록" Container 안, `Table` 바로 위에 있다. 옵션은 전체, 적금, 예금, 대출, 신용카드이고 초기값은 전체다. 필터는 `network_type` 문자열 일치로 동작한다. 평균 월납입액은 `filtered.length`가 0이면 0을 쓰므로 NaN이 나오지 않는다. 표시는 `Math.round` 후 `toLocaleString('ko-KR')`과 "원"을 붙인다. 평균이 소수가 되는 경우(예: 적금 325,000원)에는 반올림이 적용된다.

## 가입자 수 정렬

비교기는 `Number(a.subscriber_count) - Number(b.subscriber_count)`라서 문자열 비교가 아니다. 필드 타입이 이미 number이므로 `Number()`는 중복이지만 해가 없다. 내림차순은 비교 결과의 부호를 뒤집는다. 다른 열에는 `sortingField`가 없어 정렬 불가다. 코더의 CDP 증거는 전체에서 오름차순 첫 행 14번(21), 마지막 4번(210), 내림차순 반대, 대출 필터와 내림차순 조합에서 7번(88)이 처음, 9번(39)이 마지막임을 보였고 이는 요구한 기대값과 일치한다.

## 독립 검증

`npm run build`를 실행했고 `tsc -b`와 vite 빌드가 통과했다. 청크 크기 경고만 있고 Cloudscape 사용 시 예상되는 것이다. 코더가 보고한 타일 값은 기대값(전체 15/4/1,380/6, 적금 4/1/494, 예금 2/263, 대출 5/307, 신용카드 4/316)과 일치한다. 평균 월납입액(763,000원 등)은 데이터 합계로 산술 확인했다.

</details>

<details>
<summary>File map</summary>

- `src/App.tsx`: 필터 상태, 파생 지표, 5번째 타일, ColumnLayout columns=5, 컨트롤드 정렬, 표 빈 상태.
- `src/data/plans.ts`, `src/main.tsx`: 내용 확인, 변경 징후 없음.

git 저장소가 아니므로 전체 diff는 없다.

</details>
