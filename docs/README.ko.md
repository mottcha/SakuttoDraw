<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.ja.md">日本語</a> ·
  <strong>한국어</strong> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  Excalidraw 기반 스크린샷 주석 &amp; 화이트보드.<br />
  로컬 완결 · 외부 통신 없음 · 오프라인 PWA · 한국어·일본어·중국어 글꼴 지원
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="images/screenshot-ko.webp" alt="SakuttoDraw 스크린샷 주석 예시" width="860" />
</p>

---

## Excalidraw와의 차이점

- **붙여넣고, 그리고, 바로 복사.**  
  펜 필기, 민감한 정보의 검은 가리기, PNG / SVG 복사와 저장까지 모두 클릭 한 번으로 끝냅니다.

- **한국어, 일본어, 중국어 모두 깔끔하게.**  
  손글씨·표준·팝·코드·코드(손글씨) 5가지 서체 모두 각 언어에 맞는 글꼴을 지원합니다.

- **외부 통신은 일절 없이.**  
  클라우드 동기화나 외부 CDN을 쓰지 않고, 글꼴을 포함한 모든 리소스를 셀프 호스팅합니다. 엄격한 CSP로 외부 통신을 차단합니다.

- **오프라인에서도 그대로.**  
  PWA로 설치하면 오프라인 환경에서도 정상 동작합니다. 글꼴 팩은 필요한 것만 개별 다운로드하거나 삭제할 수 있습니다.

- **바로 열고, 바로 끝내는 편의 기능.**  
  시작 시 자동 초기화, 이전 캔버스 복원, 확인 대화상자 건너뛰기로 곧장 작업을 시작합니다.  
  테두리와 채우기 색상을 클릭 한 번으로 맞바꿀 수 있으며, 내보내기 모드에 맞춘 자동 조정도 지원합니다.

## 한국어 글꼴

<p align="center">
  <img src="images/font-example-ko.webp" alt="SakuttoDraw 한국어 글꼴 예시" width="860" />
</p>

- **손글씨**: Excalifont + Gamja Flower (`SakuttoKoHand`)
  - 영문 Excalifont의 필기감과 잘 어우러지는 친근한 한국어 손글씨 서체 적용
- **표준**: SakuttoKoSans (`Pretendard 600` 기반)
  - 문서, UI 설명, 화면 공유에서도 깔끔하고 가독성이 뛰어난 Pretendard SemiBold 기반 서브셋
- **팝**: Lilita One + Resource Han Rounded KR (`SakuttoKoPop`, Heavy)
  - 영문 Lilita One과 굵기·둥근 인상이 조화를 이루는 극태 둥근 고딕을 적용(현대 한글 11,172자 전체 지원)
- **코드**: SakuttoKoCode / SakuttoKoCode LG (`D2Coding v1.4.0` 기반)
  - 영문·한글 1:2 고정폭 정렬과 프로그래밍 합자(Ligatures) ON/OFF 지원
- **코드(손글씨)**: Comic Shanns (1:2) + Gamja Flower (`SakuttoKoHand`)
  - 손글씨 느낌의 영문 코드 서체 폭을 1:2로 조정하고, 한국어 손글씨 서체(`SakuttoKoHand`)를 더해 메모형 코드 표현에 대응

> **다른 언어 글꼴**: 설정에서 우선 글꼴을 변경하면 [영어](../README.md)·[일본어](README.ja.md)·[중국어 간체](README.zh-CN.md)·[중국어 번체](README.zh-TW.md) 서체로 전환할 수 있습니다(각 링크에서 서체 목록과 예시를 확인할 수 있습니다).

---

## 개발 및 빌드

```bash
npm install
npm run dev      # 개발 서버 실행
npm run test     # 테스트 실행
npm run build    # 프로덕션 빌드 (dist/)
```

`main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`을 통해 GitHub Pages에 자동 배포됩니다.

---

## 라이선스 및 크레딧

- 이 저장소의 소스 코드는 [MIT License](../LICENSE)에 따라 공개되어 있습니다.
- 그리기 엔진으로 [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)(MIT License)를 사용하며, 기타 번들된 OSS 라이브러리 및 내장 글꼴의 저작권 표시와 라이선스 전문은 [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)에 기재되어 있습니다.
