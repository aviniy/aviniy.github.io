---
title: Dreamhack devtools-sources
description: 개발자 도구를 이용한 간단한 워게임 풀이
category: Dreamhack Web
tags:
  - Dreamhack
  - Wargame
createdAt: 2026-11-30
updatedAt: 2026-11-30
draft: false
---
# DH - devtools-sources

## 문제

![image.png](/images/image-92.png)

link: [devtools-sources | Wargame | Dreamhack](https://dreamhack.io/wargame/challenges/267)



## 문제 파일 확인

![image.png](/images/image-91.png)

문제를 다운 받아주고 열어보니 위와 같이 웹 관련 파일들이 나온다. 문제에서 개발자 도구를 사용하라고 하였으니 브라우저로 `index.html`을 들어가서 `f12`를 눌러 확인해보자..

## 풀이

![image.png](/images/image-94.png)

그럼 이렇게 개발자 도구가 켜지고 다양한 소스 파일들을 열람할 수 있다. 웹 취약점을 이용한 문제가 아닌 그냥 파일 소스를 제공한걸로 봐선, 코드 내부에 플래그가 숨겨져 있을 가능성이 있다고 생각한다. 개발자 도구에 검색기능을 활용하여 찾아보도록 한다.

![image.png](/images/image-90.png)

위와 같이 `main.scss`에 플래그가 주석처리가 되어있음을 확인할 수 있다.

주석 처리 된 부분:

```
// DH{2ed07940b6fd9b0731ef698a5f0c065be9398f7fa00f03ed9da586c3ed1d54d5}WEBPACK FOOTER //
```

### 플래그

```
DH{2ed07940b6fd9b0731ef698a5f0c065be9398f7fa00f03ed9da586c3ed1d54d5}
```



&nbsp;