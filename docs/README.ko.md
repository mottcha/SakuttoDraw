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
  로컬 전용 · 외부 통신 없음 · 오프라인 PWA · 한국어·일본어·중국어 글꼴 지원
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

## 특징

- **붙여넣고, 그리고, 선명하게 복사.**  
  펜 필기, 민감 정보 가리기, PNG / SVG 복사 및 저장까지 모두 클릭 한 번으로. 붙여넣은 이미지와 글자 크기에 맞춰 내보내기 해상도도 자동으로 최적화합니다.

- **매번 초기화. 하지만 바로 복원.**  
  열 때마다 자동으로 초기화되어 바로 그리기 시작할 수 있습니다. 이전 캔버스는 자동으로 저장되므로 언제든 다시 불러와 이어갈 수 있습니다.

- **한국어, 일본어, 중국어 모두 깔끔하게.**  
  손글씨·표준·팝·코드·코드(손글씨) 5가지 서체 모두 각 언어에 맞는 글꼴을 지원합니다.

- **외부 통신은 전혀 없이.**  
  클라우드 동기화나 외부 CDN을 사용하지 않고, 글꼴을 포함한 모든 리소스를 셀프 호스팅합니다. 엄격한 CSP로 외부 통신을 차단합니다.

- **오프라인에서도 그대로.**  
  PWA로 설치하면 오프라인 환경에서도 문제없이 동작합니다. 글꼴 팩은 필요한 것만 골라 다운로드하거나 삭제할 수 있습니다.

## 한국어 글꼴

<p align="center">
  <img src="images/font-example-ko.webp" alt="SakuttoDraw 한국어 글꼴 예시" width="860" />
</p>

- **손글씨**: Excalifont + Gamja Flower 기반 (SakuttoKoHand)
  - 영문 Excalifont의 필기감과 잘 어우러지는 친근한 한국어 손글씨 서체
- **표준**: Pretendard SemiBold 기반 (SakuttoKoSans)
  - 문서, UI 설명, 화면 공유에서도 깔끔하고 가독성이 뛰어난 모던 고딕 서체
- **팝**: Lilita One + Resource Han Rounded KR Heavy 기반 (SakuttoKoPop)
  - 영문 Lilita One과 굵기·둥근 형태가 조화를 이루는 아주 굵은 둥근 고딕(현대 한글 11,172자 전체 지원)
- **코드**: D2Coding / D2CodingLigature v1.4.0 기반 (SakuttoKoCode)
  - 영문·한글 1:2 고정폭 정렬과 프로그래밍 합자(Ligatures) ON/OFF 지원
- **코드(손글씨)**: Comic Shanns (1:2) + Gamja Flower 기반 (SakuttoKoHand)
  - 영문 코드 서체의 폭을 1:2로 맞추고 한국어 손글씨를 더한 메모 느낌의 고정폭 코드 서체

※ 웹 최적화(서브셋팅 등)를 거치며 일부 글꼴은 OFL 1.1의 RFN 조항에 따라 이름을 변경했습니다.

> **다른 언어 글꼴**: 설정에서 우선 글꼴을 변경하면 [영어](../README.md)·[일본어](README.ja.md)·[중국어 간체](README.zh-CN.md)·[중국어 번체](README.zh-TW.md) 서체로 전환할 수 있습니다(각 링크에서 서체 목록과 예시를 확인할 수 있습니다).

---

## 개발 및 빌드

```bash
npm install
npm run dev      # 개발 서버 실행
npm run test     # 테스트 실행
npm run build    # 프로덕션 빌드 (dist/)
```

---

## 라이선스 및 크레딧

- **소스 코드**: [MIT License](../LICENSE)
- **드로잉 엔진**: [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) (MIT License)
- **OSS 및 내장 글꼴**: [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)에 저작권 고지 및 라이선스 전문 수록
