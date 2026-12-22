---
title: 파일 권한과 소유권
description: 리눅스의 파일 권한과 소유권에 대해 알아보는 글
category: Linux
urlSlug: file-permissions
tags:
  - Linux
  - File Permissions
  - Access Control
  - File Attributes
  - chmod
  - chattr
  - ACL
  - DAC
  - MAC
  - FileSystem
  - Capabilities
createdAt: 2026-12-22
updatedAt: 2026-12-22
draft: false
bodyFont: sans
bodySize: 16px
---
# 공부하게 된 계기

최근 리눅스마스터 2급을 준비하면서 리눅스의 파일 권한과 소유권에 대해 공부했다. 시험에서는 주로 `chmod`, `chown`, `umask` 등의 명령어와 기본적인 권한 체계를 다뤘다. 하지만 실제 리눅스에는 이보다 다양한 접근 제어 및 파일 보호 메커니즘이 존재한다.

어느날 관련 영상을 보다가, `chattr`를 이용하면 root 사용자조차 불변 속성을 해제하기 전까지 특정 파일을 수정하거나 삭제할 수 없다는 사실을 알게 되었다. 이를 계기로 리눅스의 파일 권한 체계가 단순히 읽기, 쓰기, 실행 권한을 부여하는 것에서 끝나는 것이 아니라는 점에 흥미가 생겼다.

이번 글에서는 기존에 공부했던 내용을 복습하면서 파일 권한, 특수 권한, 파일 속성, ACL, Linux Capabilities 등 리눅스의 다양한 접근 제어 메커니즘을 직접 실습하며 깊이 있게 알아보고자 한다.



&nbsp;