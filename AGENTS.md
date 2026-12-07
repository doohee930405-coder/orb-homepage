# 프로젝트 규칙 (Project Rules)

## 빌드 및 배포 지침 (Build & Deployment)

1. **자동 빌드 및 배포 환경**
   - 이 프로젝트는 GitHub에 `push`하면 Cloudflare Pages가 자동으로 빌드 및 배포를 수행합니다.

2. **로컬 빌드 및 서버 실행 금지**
   - 사용자가 명시적으로 요청하지 않는 한, 로컬 환경에서 다음과 같은 빌드 및 서버 실행 명령어를 **절대 실행하지 마십시오**:
     - `npm run build`
     - `npm run dev`
     - `npx vite build`
     - 기타 로컬 빌드 및 개발 서버 실행 명령어 (`vite`, `vinext dev`, `next build`, `wrangler pages dev` 등)

3. **코드 수정 후 작업 절차**
   - 코드 수정 작업이 끝난 후에는 로컬 빌드를 테스트하지 말고 다음 단계만 수행하십시오:
     1. 파일 저장
     2. `git commit` 및 `git push`


## 칼럼 마이그레이션 및 SEO·AEO·GEO 규칙 (Column Migration Rules)

- 칼럼 작성, 마이그레이션, 수정 또는 보강 요청 시 반드시 [COLUMN_MIGRATION_GUIDE.md](COLUMN_MIGRATION_GUIDE.md)를 참조하고 준수하십시오.
- 신규 글은 `/admin/columns` 일괄 마이그레이션 시스템을 통해 이전하며, 채팅으로 직접 칼럼 추가·보강을 요청받을 때도 1·2단계의 모든 SEO·AEO·GEO 규격(상단 3줄 즉답 요약, 비교표 1개, 하단 FAQ 3문항 및 단일 스키마 연동, 의료법·진료시간 준수, 기존 `slug` 및 `datePublished` 보존)을 자동 수행하십시오.
