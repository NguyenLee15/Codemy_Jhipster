# Learning Player 2.0 UI

## Goal

Improve the learning experience for enrolled learners by making lesson navigation, progress, notes, resources, and the next action clearer without expanding into new learning systems such as quizzes or certificates.

## Scope

This is a single UI improvement slice focused on:

- the enrolled-course learning player
- the learner course list
- responsive behavior for tablet and mobile

It does not add certificates, quizzes, streaks, social features, AI tutoring, or a new backend module.

## Current State

The project already provides:

- lesson video playback and YouTube/video URL support
- saved video position
- previous/next lesson navigation
- automatic next lesson behavior
- lesson completion progress
- lesson notes
- lesson resources
- course review submission
- desktop and mobile responsive layouts

The current player should preserve these capabilities and improve their hierarchy and discoverability.

## Recommended Design

### Learning Player Layout

Desktop:

- keep the video/player as the primary column
- show curriculum in a right-hand sidebar
- keep the current section and current lesson visibly highlighted
- show completed lessons with an accessible status indicator
- show course progress above or below the sidebar

Mobile and narrow tablet:

- prioritize the video and active lesson title
- move curriculum into a bottom sheet or expandable drawer
- provide a stable previous/next lesson action near the player
- avoid a persistent two-column layout that reduces video size

### Lesson Actions

Provide four clear actions:

- mark the active lesson complete/incomplete
- open the previous lesson
- open the next incomplete lesson
- restore the saved position when reopening

If the video is unavailable, show an explicit error state with a retry action. Keep the existing demo fallback behavior only as a clearly identified fallback; it must not silently substitute unrelated content for the requested lesson.

### Player Tabs

Keep the existing tab model and improve its information hierarchy:

- `Nội dung`: lesson summary and learning objectives
- `Tài nguyên`: downloadable lesson resources
- `Ghi chú`: create, edit, and delete personal notes
- `Đánh giá`: submit or change a course review after learning

The active tab should remain understandable on mobile and not require horizontal ambiguity.

### Course Progress

Show:

- completion percentage for the enrolled course
- completed lesson count
- current lesson title
- next recommended lesson
- clear course completion state

The learner course list should add or improve:

- continue/begin/review action text based on progress
- a visible progress bar
- sorting or tabs for all, in progress, and completed
- a prominent continue-learning card for the most recent or lowest-progress course

## Interaction Rules

- Changing lesson must update the active lesson title and current progress state.
- Completion state must update immediately and remain consistent after API refresh.
- Saved video position must not override an intentional seek to a new position.
- Auto-next must remain optional and explicitly visible.
- Loading, empty, permission-denied, and network-error states must remain recoverable.
- Keyboard focus must remain visible for navigation and dialogs.
- Touch targets must remain usable on mobile.

## Error and Empty States

- course not enrolled: retain the existing purchase/locked view
- lesson load failure: retry action with concise explanation
- no resources: explicit empty state
- no notes: a helpful empty state with an add action
- no review: encourage feedback only after course access or an appropriate lesson milestone
- video failure: retry plus a clear fallback/error message

## Out of Scope

Do not include in the first implementation:

- quizzes or scored assessments
- certificates or badge systems
- streaks and leaderboards
- comments or discussion threads
- offline downloads
- AI-generated summaries
- a redesign of checkout or course discovery

## Verification

Before completion, verify:

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
- desktop player navigation and tab behavior
- mobile curriculum drawer/bottom-sheet behavior
- saved playback position
- mark complete/incomplete
- previous/next lesson behavior
- auto-next behavior
- resource, note, review, loading, and error states
