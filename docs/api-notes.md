# API notes

Checked on 26 Dec 2026 against the backend's code (`GENIOUS123/carbontraceadmin`, `staging` at 28a1115), run locally.

| Route | Body / notes |
| --- | --- |
| `POST /frontend/auth/signup` | `name, email, password, location`, optional `contactNumber`. Login works before the email is confirmed. |
| `GET /frontend/projects` | Rows carry `id`; every other route sends `_id`. |
| `POST /project-onboarding/projects` | `projectName, projectGroup (id), projectType, fromYear, toYear, location, description`, optional `programType`. Starts before 2014 can never be cleared. |
| `GET/PUT/DELETE /project-onboarding/projects/:id` | Owner or reviewer. |
| `POST .../:id/documents` | multipart `documentType, file` (10 MB, 20 per project) |
| `POST .../:id/video` | multipart `file` (100 MB) |

Steps: 1 submitted (also under_review), 2 approved_for_verification, 3 verifier_assigned, 4 under_audit, 5 vr_vs_submitted, 6 approved. Read the step from `status`: `PATCH /status` doesn't move `approvalStep`.

## Fixed on the backend's `side-changes` branch, not on staging yet

1. Signed-in accounts that aren't admins get 403 on every route (404 where the demo is off): `staging/demoRoutes.js` guarded all paths.
2. Document and video uploads fail with "Unexpected field".
3. Issuing credits always answers "already issued".
4. `?status=submitted` listed unreviewed projects to anyone; a search for `(` crashed.
5. Email links opened the API instead of this site. Set `FRONTEND_URL` on the backend to this site's address.

## Still open on the backend

1. A project leaves the public list at steps 3 to 5 and returns at 6.
2. Files saved with the `local` storage driver have no download URL. Use the `s3` driver.
3. The public project record includes every uploaded document. This site doesn't show them.
4. The API lets an owner edit or delete a project after approval. This site hides those buttons.
5. The login limit (30 per 15 minutes) counts by IP address, and visitors coming through this site's proxy may share one.
