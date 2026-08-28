# Trigger Submission Fix Report

Updated: 2026-08-28. No credentials, access tokens, API keys, or passwords are included in this report.

## Root cause

```text
CLASSIFICATION=PROFILE_MISSING
SUPABASE_CODE=23503 (foreign-key contract; authenticated live capture blocked by unavailable confirmed test credentials)
DB_CONSTRAINT_OR_POLICY=ideas.submitted_by REFERENCES public.users(id); INSERT RLS requires submitted_by = auth.uid()
DESCRIPTION=The repository defined handle_new_auth_user(), but never created the advertised on_auth_user_created trigger. A live diagnostic signup returned HTTP 200 with an auth user and no session pending email confirmation; a targeted live query found zero matching public profiles. Confirmed users can therefore authenticate without the public.users row required by ideas.submitted_by. The original UI exposed the raw database message or a generic fallback instead of classifying it.
```

Additional directly observed live evidence:

```text
AUTH_SIGNUP_HTTP=200
AUTH_USER_CREATED=true
AUTH_SESSION_PRESENT=false (email confirmation required)
MATCHING_PUBLIC_PROFILES=0
ANONYMOUS_IDEAS_INSERT_HTTP=401
ANONYMOUS_IDEAS_INSERT_CODE=42501
ANONYMOUS_IDEAS_INSERT_MESSAGE=new row violates row-level security policy for table ideas
LIVE_IDEAS_VISIBLE_TO_ANON=0
```

The authenticated `23503` response is dictated by the live/repository foreign key when the missing profile attempts the insert, and is covered by an explicit classifier test. It is not claimed as a captured hosted response because no confirmed test identity was available.

## Implementation

```text
CANONICAL_SUBMISSION_PATH=src/services/ideaSubmission.ts::submitIdea
ERROR_CLASSIFICATION=Typed AUTH_REQUIRED, PROFILE_NOT_READY, PERMISSION_DENIED, VALIDATION_FAILED, CONFIGURATION_ERROR, NETWORK_ERROR, DATABASE_ERROR
USER_FEEDBACK=Safe headline and actionable explanation; retry shown only for retryable failures; form values preserved
DIAGNOSTIC_LOGGING=[TRIGGER_SUBMISSION_FAILED] structured development-only context without credentials
SECONDARY_FAILURE_ISOLATION=Scoring, score update, and activity logging use isolated settled outcomes after a persisted row is returned
```

Both `CreateIdeaModal.tsx` and `useIdeas.ts` now call the same service. A submission is successful only when `.insert(...).select().single()` returns a row with an id. Secondary failures never turn that successful core result into a submission failure.

## Database

```text
SCHEMA_MATCH=YES_IN_REPOSITORY; HOSTED_MIGRATION_PENDING_CREDENTIAL_GAP
RLS_INSERT_POLICY=authenticated; submitted_by = auth.uid(); unchanged and not weakened
PROFILE_DEPENDENCY=ideas.submitted_by -> public.users.id; migration installs auth trigger and backfills missing profiles
STATUS_CONSTRAINT=submitted | triggered | active_trigger
CATEGORY_CONSTRAINT=idea | mobilization | build | knowledge | civic | crisis
TITLE_CONSTRAINT=trimmed length 3..120
DESCRIPTION_CONSTRAINT=trimmed length 10..5000
```

The new checks are `NOT VALID`: they enforce new and changed records immediately without making deployment fail on unknown historical rows. Existing null category/status values are normalized before `NOT NULL` is applied.

## Tests

```text
AUTHENTICATED_SUBMISSION=PASS_UNIT
PERSISTED_RECORD_RETURNED=PASS_UNIT
UNAUTHENTICATED=PASS_UNIT
RLS_DENIAL=PASS_UNIT
VALIDATION_FAILURE=PASS_UNIT
CONFIGURATION_FAILURE=PASS_UNIT
NETWORK_FAILURE=PASS_UNIT
PROFILE_REPAIR=PASS_UNIT
PROFILE_FOREIGN_KEY_CLASSIFICATION=PASS_UNIT
SECONDARY_FAILURE=PASS_UNIT
RETRY=PASS_COMPONENT
FORM_PRESERVATION=PASS_COMPONENT
PERSIST_AFTER_RELOAD=SKIPPED_CREDENTIAL_HOSTED
PLAYWRIGHT=9 LOCAL SHELL/ROUTE TESTS PASS; HOSTED MUTATION SPEC ADDED, NOT RUN WITHOUT DEDICATED CREDENTIALS
```

## Quality

```text
LINT=PASS_WITH_157_EXISTING_WARNINGS
TYPECHECK=PASS
BUILD=PASS
UNIT_COMPONENT_TESTS=18_PASS
```

## Result

```text
ORIGINAL_SILENT_FAILURE=FIXED_IN_CODE; HOSTED_PROFILE_MIGRATION_PENDING
TRIGGER_SUBMISSION=RETURNS ONLY A PERSISTED ROW OR A TYPED ACTIONABLE ERROR
USER_ERROR_EXPERIENCE=ACTIONABLE, RETRYABLE WHERE SAFE, RAW DATABASE DETAILS HIDDEN
E2E_STATUS=LOCAL_PASS; HOSTED_PERSISTENCE_BLOCKED_CREDENTIAL_AND_MIGRATION
```
