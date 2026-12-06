# Development Guide

Team workflow, coding standards, and GitHub collaboration guide for the **Lab Equipment Borrowing & Tracking System** (5-member WDB team).

---

## Branch Strategy

- `main`: Production-ready, protected branch. **No direct pushes.**
- `develop`: Integration branch for completed features.
- `feature/*`: Individual feature branches created from `develop`:
  - `feature/auth`
  - `feature/equipment`
  - `feature/borrowing`
  - `feature/issue-return`
  - `feature/dashboard`

---

## Daily Developer Workflow

1. Sync `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   ```
2. Create or switch to your feature branch:
   ```bash
   git checkout -b feature/equipment
   ```
3. Work inside `frontend/` or `backend/` independently.
4. Before committing, run local checks in the app(s) you modified:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```
5. Commit with clear, meaningful messages and push your feature branch:
   ```bash
   git push -u origin feature/equipment
   ```
6. Open a Pull Request into `develop` using the PR template. At least one teammate must review before merging.
7. Never force-push shared branches (`main`, `develop`).

---

## Configuring GitHub Branch Protection

Repository admins should configure Branch Protection Rules on GitHub (**Settings → Branches → Add branch protection rule**) for `main` (and optionally `develop`):

1. **Branch name pattern**: `main`
2. Enable **Require a pull request before merging** (at least 1 approval).
3. Enable **Require status checks to pass before merging** and select:
   - `frontend-ci`
   - `backend-ci`
4. Enable **Do not allow bypassing the above settings** (recommended).
5. Disable force pushes and branch deletions.
