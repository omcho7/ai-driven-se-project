# IronLog Mission

## Purpose

IronLog is a personal strength-training tracker for organizing training blocks,
logging workouts, and recording the details that make progress useful to review.

## MVP Outcome

IronLog will let a user create and maintain training blocks, log workouts and
their exercises and sets, tag sessions with quick-select tags, add post-workout
notes, and use basic CRUD operations for all core records. Users can register,
log in and log out, and only access data they own.

Equally prioritize:

- a clean, functional, mobile-first experience for routine workout logging
- a structured, consistent data model ready for later RAG and MCP features

## Core Session Data

Each workout can include:

- quick-select tags: Good Energy, Fatigued, PR Hit, Joint Tightness, Rushed,
  and Sore
- free-text post-workout notes
- its exercises and sets
- its parent training block
- users, including account registration, login, logout, and data ownership

## Product Principles

- Keep workflows fast and focused on entering or reviewing a workout.
- Preserve structured fields so later summaries and search remain reliable.
- Avoid over-engineering; prefer small, understandable features and APIs.
- Use clear feedback for loading, success, validation, and error states.

## Later Features

After core CRUD is usable, workout notes, tags, and block summaries will support
a RAG "ask" feature that answers questions and cites sources. The application
will also be exposed as an MCP server with at least three tools, including a
write tool.

## Out of Scope

- Wearable syncing
- Social feeds
- Automated periodization or workout generation
- Nutrition tracking
