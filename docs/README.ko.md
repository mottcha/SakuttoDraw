<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">日本語</a> ·
  <a href="README.en.md">English</a> ·
  <strong>한국어</strong> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  Excalidraw를 기반으로, 스크린샷에 빠르게 주석을 달고 이미지로 내보내는 데 특화된 로컬 완결형 웹 앱(PWA)입니다.<br />
  실시간 공동 편집이나 클라우드 공유 기능 없이, 모든 그리기와 이미지 내보내기를 브라우저 내부에서 완전히 처리합니다.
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
  스크린샷 주석에 최적화된 UI.  
  펜으로 필기하기, 민감한 정보 검은 가리기, PNG/SVG 클립보드 복사 및 이미지 저장까지 모두 버튼 하나로 끝납니다.

- **한중일 4개 언어에 맞춘 5가지 서체.**  
  손글씨·표준·팝·코드·코드(손글씨) 5종 모두를 한국어·일본어·중국어(간체/번체) 각각의 자연스러운 자형으로 깔끔하게 표현합니다.  
  우선 글꼴은 언제든 전환할 수 있으며, 손글씨에서 한자 자형이 어색하게 섞이는 이질감도 말끔히 해소했습니다.

- **외부 통신은 일절 없습니다.**  
  클라우드 동기화도, 외부 CDN 접속도 없습니다.  
  글꼴을 포함한 모든 리소스를 셀프 호스팅하며, 엄격한 CSP로 외부 통신을 원천 차단합니다.

- **완전 오프라인 PWA 지원. 필요한 글꼴만 가볍게.**  
  PWA로 설치해 로컬 앱처럼 쾌적하게 사용할 수 있습니다.  
  서체별 글꼴 팩을 필요한 만큼만 개별 다운로드하거나 삭제할 수 있어, 오프라인 환경에서도 군더더기 없이 쓸 수 있습니다.

- **일상의 워크플로를 가속하는 디테일.**
  - 실행 시 자동 초기화
  - 초기화 전 자동 백업(**이전 캔버스로 복원**)
  - 기본 펜·배경 색상, 확인 대화상자 건너뛰기, 깔끔하게 정돈된 우클릭 메뉴
  - 선과 채우기 색상 맞바꾸기(`Shift+X`)
  - 내보내기 모드(**스크린샷 / 캔버스**) 전환에 맞춘 자동 최적화
  - 내보내기 시 자동 배율 조정 등등...

## 한국어 글꼴

<p align="center">
  <img src="images/font-example-ko.webp" alt="SakuttoDraw 한국어 글꼴 예시" width="860" />
</p>

- **손글씨**: Excalifont + Gamja Flower (`SakuttoKoHand`)
  - 영문 Excalifont의 필기감과 잘 어우러지는 친근한 한국어 손글씨 서체 적용
- **표준**: SakuttoKoSans (`Pretendard 600` 기반)
  - 문서, UI 설명, 화면 공유에서도 깔끔하고 가독성이 뛰어난 Pretendard SemiBold 기반 서브셋
- **팝**: Lilita One + Jua (`SakuttoKoPop`)
  - 영문 Lilita One과 조화를 이루는, 제목과 강조에 눈에 띄는 배달의민족 주아체 적용
- **코드**: SakuttoKoCode / SakuttoKoCode LG (`D2Coding v1.4.0` 기반)
  - 영문·한글 1:2 고정폭 정렬과 프로그래밍 합자(Ligatures) ON/OFF 지원
- **코드(손글씨)**: Comic Shanns (1:2) + Gamja Flower (`SakuttoKoHand`)
  - 손글씨 느낌의 영문 코드 서체 폭을 1:2로 조정하고, 한국어 손글씨 서체(`SakuttoKoHand`)를 더해 메모형 코드 표현에 대응

> **우선 글꼴 설정**: **글꼴 설정**에서 **일본어**(SetoJP / BIZ UDPGothic / Mochiy Pop / SakuttoCode)·**중국어 간체**(Xiaolai / Noto Sans SC / LXGW 975 Yuan / Sarasa SC)·**중국어 번체**(AllSeto / Noto Sans TC / GenSenRounded2 TW / Sarasa TC)·**표준(영어)** 프로필로 전환할 수 있습니다. 자세한 내용은 각 언어별 README([日本語](../README.md) / [English](README.en.md) / [简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md))를 참고하세요.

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
