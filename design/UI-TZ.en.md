# UI specification: ПУЛЬТ — Android remote for DeepSeek Harness

**English reference (condensed).** The normative, full specification is the Russian
[UI-ТЗ](UI-TZ.md); the source of truth for visual values is [assets/mockup.css](assets/mockup.css)
and the interactive [mockup.html](mockup.html). This reference covers the design system, screen
map, key screens, localization and acceptance expectations for the public repository.

## 1. Product frame

ПУЛЬТ lets the owner control DeepSeek Harness on their computer from an Android phone over a
self-hosted server. The UI must answer three questions in a second: is the PC connected and how,
what is the agent doing now, and does anything need approval?

- **Design idea:** "night console" — graphite surfaces, warm off-white text, one amber accent,
  mint for connection/success, coral for errors/declines.
- **Principles:** status is always visible; one primary action per screen; one-hand reachability;
  calm motion; clear wording; no decoration without meaning.
- **Not in the MVP:** multi-account switching, Remote Web admin, ads, gamification, decorative
  gradients, third-party brand marks, any upstream paid-plan or hosted-service promotion.
- **Brand rule:** the wordmark **ПУЛЬТ**, the Android launcher label **Пульт** and the brand mark
  never change across locales. Everything else is localized. Russian and English are required
  languages for the MVP; inherited upstream locales stay behind review.
- **Public data rule:** no real names, usernames, machine paths, tokens or personal screenshots
  in code, docs, commits or issues. Demo values: `owner`, `C:\Projects\dsh-pult`,
  `remote.example.com`, `192.168.1.42`, workspaces `Дом` / `Работа`, project `dsh-pult`.

## 2. Design tokens

### Colour (`design/assets/mockup.css`)

| Token | Value | Role |
|---|---|---|
| `bg` | `#0C1112` | App canvas |
| `surface-1` | `#12191A` | Cards, grouped lists, sheets |
| `surface-2` | `#182122` | Raised surface, user bubble, composer |
| `surface-3` | `#202B2C` | Active surface, icon wells, sheet handle |
| `surface-4` | `#2A3637` | Stronger dividers/disabled elements |
| `line` | `#263132` | Card, input and secondary-button borders |
| `line-soft` | `#1C2728` | Row separators inside cards |
| `text` | `#F4F0E7` | Headings, messages, values |
| `text-2` | `#A6B2AD` | Descriptions, captions, inactive tabs |
| `text-3` | `#84918D` | Hints, metadata, placeholders |
| `text-4` | `#5E6B67` | Quiet labels, separators |
| `amber` | `#FFB23E` | The single primary accent: main button, active tab, waiting status |
| `amber-strong` | `#FFC15C` | Pressed/hover accent |
| `amber-ink` | `#16130C` | Text/icons on amber |
| `amber-soft` / `amber-line` | `rgba(255,178,62,.12)` / `.34` | Active/waiting fills and outlines |
| `mint` / `mint-soft` | `#86DCC3` / `rgba(134,220,195,.12)` | Connected, running, approved, done |
| `coral` / `coral-soft` | `#FF8172` / `rgba(255,129,114,.12)` | Disconnected, failed, declined, sign out |

Rules: amber is the only accent used for actions; mint and coral are semantic only. Status is
never conveyed by colour alone — always pair it with text and/or an icon. The palette and dark
surface ladder are implemented in the app theme (`packages/app-core/src/ui/theme.ts`).

### Typography, grid and shapes

- **Golos Text** — UI and display text, full Cyrillic; **JetBrains Mono** — commands, paths,
  addresses and `LAN / P2P / TURN / RELAY` route labels. Both fonts are local; no CDN.
- Display (login) 36/37.5 dp weight 800, tracking −0.04em; screen title 27/30 weight 700,
  −0.03em; sheet title 19–20/24–26 weight 700; block title 15.5–18 weight 600; body 15/21.75;
  chat message 14.5/22.5; buttons 14.5–15 weight 600; captions 11–13; mono 10–12.5.
- 4 dp grid; base spacing 4, 8, 12, 16, 20, 24, 32; screen gutter 20 dp (chat 16 dp). Logical
  canvas 390 × 856 dp; chat top bar 58 dp; other screens' topline 46 dp.
- Floating bottom navigation: 66 dp high, 16 dp side / 24 dp bottom margins, radius 26 dp; three
  equal tabs: **Пульт** (`broadcast`), **Сессии** (`chat-circle-dots`), **Настройки**
  (`sliders-horizontal`). On small screens the label of the "Пульт" tab follows the section name
  (in EN it reads "Remote").
- Radii: cards and sheets' content 24 dp; bottom sheets 28 dp top; inputs and main buttons 16 dp;
  chips, status pills, avatars and composer are full capsules. Border 1 dp `line`; `line-soft`
  between rows. Shadows only on floating layers (sheet, FAB, toast).
- Icons: Phosphor (MIT), regular for actions, fill for selected/system status. Touch targets are
  at least 44–48 dp even when the glyph is 22–36 dp.
- Motion: screen switch 220 ms fade + 6 dp rise; sheet 340–360 ms `cubic-bezier(.2,.82,.22,1)`;
  button press 120 ms scale 0.98; approval/message appear 250–260 ms fade + 8 dp; pulsing status
  dot 2.4 s; spinner 700 ms/rev; toast 2.3 s. All motion is disabled when reduced motion is on.
  Haptics: light impact on approve/decline only.

## 3. Information architecture

| # | Screen / layer | Type | When |
|---|---|---|---|
| 01 | Sign in | Full screen, first launch | Not signed in |
| 02 | Пульт (home) | Bottom-nav tab | After sign-in |
| 03 | Sessions | Bottom-nav tab | After sign-in |
| 04 | Chat | Full screen inside Sessions | Tap a session or live card |
| 05 | Approval | Sheet over chat | Incoming approval request or "Ждёт ответа" |
| 06 | Model & reasoning | Sheet over chat | Tap model subtitle / "⋯ → Change model" |
| 07 | Settings | Bottom-nav tab | Tab or avatar tap |
| 08 | Connection lost | State of Пульт tab | Host unreachable |
| — | Session actions | Sheet over chat | "⋯" in chat header |
| — | How to connect your PC | Sheet over sign-in | Link under "Войти" |
| — | New session | Sheet over Sessions | FAB "+" |

Navigation is one stack with back: the Android system Back first closes sheets, then returns
within the stack. Topline on every tab: brand mark + ПУЛЬТ on the left, avatar on the right.

## 4. Screens and layers

**01 · Sign in.** Brand mark and ПУЛЬТ at top, a small "own network" capsule; two-line display
headline "Твой DSH. В кармане."; decorative amber arcs at ~0.1 opacity. A `surface-1` card holds
Server address (mono, example `http://192.168.1.42:8080`, hint about own PC/VPS and HTTPS for
public addresses), Login (`owner`, autocomplete username), Password (masked, eye toggle,
autocomplete current-password). Full-width 52 dp amber "Войти" button with arrow; secondary
text "Как подключить свой ПК?" opens the help sheet; bottom lock line "Данные идут только на
твой сервер." Focus ring is amber; Enter submits; the button shows "Подключаюсь…" and disables
while pending; errors stay near the form without clearing input. Public addresses require HTTPS;
private/LAN addresses are the documented exception. No third-party OAuth buttons on this screen.

**02 · Пульт (home).** Topline with avatar. Mint capsule "На связи" with a pulsing dot, plus
route summary. H1 host name ("Домашний ПК") and metadata line `Windows 11 · DSH 0.3.0-rc.1 ·
плагин 0.6.11-pult`. **Route bar**: `surface-1` card with four equal key segments `LAN · P2P ·
TURN · RELAY`; exactly one is active, with text + icon + colour. "Сейчас работает" section and
session count; the active live-card is a full-width amber-outlined button with title, status and
latest event; no active sessions shows a calm empty state. "Хосты" group card lists each host
with desktop icon tile (38 dp), name, status dot and "Не в сети · был(а) …" metadata. Content
scrolls behind the floating bottom navigation.

**03 · Sessions.** Topline; H1 "Сессии" with current-host status on the right. 48 dp search field
("Найти сессию или …"). Horizontally scrollable workspace chips (`dsh-pult`, `Дом`, `Работа`);
search and workspace filter apply together and changing workspace does not clear the query.
Session list in a `surface-1` card: status dot (amber pulsing = waiting, mint = running, coral =
failed), one-line title with ellipsis, mono time on the right, preview of the latest event, mono
workspace label and optional status mini-pill. Waiting rows get a soft amber gradient. Loading
uses five ~82 dp skeleton rows rather than a full-screen spinner. FAB "+" (amber 56 dp) opens the
New session sheet (workspace chips, title field, "Создать сессию" → chat). Empty search/filter
state is a dashed-outline block with a magnifier icon and reset action.

**04 · Chat.** 58 dp header: round "←" (44 dp) back to Sessions, centred session title + model
subtitle button, "⋯" actions. Feed: date divider; user messages in a right-aligned `surface-2`
bubble with 20/20/6/20 radii and max-width 86%; assistant messages without a bubble with a
23 dp brand mark on the left; collapsible reasoning line with sparkle icon and "Размышлял 2,4 с";
tool-steps card in `surface-1` (18 dp radius) with running/complete/failed rows; final text
blocks. **Approval slot** inside the assistant message: pending shows amber-bordered
`approval-card` with exact target, command/path and two single-shot buttons "Разрешить" and
"Отклонить" (no "allow for session" / "allow always"); approved collapses to "Разрешено" and
appends the final block; declined collapses to "Отклонено" and shows the assistant's calm
explanation. Composer floats over the feed on a `bg` gradient: capsule container, "+" button,
text field, model chip, send button; while streaming a muted "Печатает…" indicator is shown and
replaced by text as chunks arrive; Enter sends, sending is disabled while empty or busy.

**05 · Approval sheet.** Opens for live incoming requests or by tapping a waiting card. Header
"Требуется подтверждение", request kind pill, exact target and command/path in mono, optional
details, countdown if the server provides a deadline. Primary amber "Разрешить", secondary
outlined "Отклонить"; both single-shot, disabled while the response is in flight. Declining sends
an explicit decline and never leaves the request pending. Closing the sheet without answering
keeps the request pending in the feed.

**06 · Model sheet.** "Модель и размышления": list of available models with the selected one
marked in amber, reasoning-effort segmented control (e.g. Off / Low / Medium / High), short
explanations; Apply closes the sheet and persists the choice for the session. Unavailable models
are disabled with a hint, not hidden silently.

**07 · Settings.** Grouped list sections: Account (avatar, `owner`, server address, sign out in
coral); Language (Russian / English); Server connection (address field, status, route
preference); Notifications and attention; Security (terminal permission status, debug logging
off by default); About (version, licenses, links). Rows have 44+ dp touch targets; destructive
actions use coral text and a confirmation. Sign out returns to Sign in and clears local secrets.

**08 · Connection lost.** The Пульт tab keeps its topline but replaces live content with a calm
`offline-card`: coral status "Нет связи", host name, last-seen time, one primary "Повторить"
button, secondary "Открыть настройки"; it explains that the host may simply be asleep and that
the session list stays available only for cached data. No fabricated data or fake "online" state.

## 5. Components, states and copy

- Buttons: primary amber filled 52 dp / 16 dp radius, dark label; secondary transparent with
  `line` border; text button for quiet actions; circular icon buttons 44–48 dp. Every loading
  state disables the button and shows a spinner or ellipsis label.
- Statuses: Connected (mint), Running (mint + mono timer), Waiting for answer (amber + pulsing
  ring), Offline (coral/grey dot + last-seen text), Declined (coral), Ready (mint).
- Action vocabulary is shared by UI and accessibility labels: Войти / Sign in, Повторить / Retry,
  Разрешить / Approve, Отклонить / Decline, Открыть чат / Open chat, Сменить модель / Change model,
  Новая сессия / New session, Выйти / Sign out, Настройки / Settings.
- Inputs: 48 dp height, 16 dp radius, label above the field, placeholder for examples, error
  message directly under the field and announced to screen readers.

## 6. Accessibility and Android specifics

- Contrast: primary text on canvas ≈ 16.7:1; secondary on surfaces 8.1:1; tertiary ≥ 4.5:1 for
  non-decorative text. Never use colour alone for status. Font scaling up to 130% must not clip
  controls: grids and cards grow vertically.
- Screen-reader labels on every icon-only button; live regions for connection state, incoming
  approvals and streaming completion; focus moves to a newly opened sheet and returns to the
  trigger after close. Sheet/scrim dismiss and hardware Back behave identically; touch targets at
  least 44–48 dp; reduced motion honoured; haptics only on approve/decline.
- Edge-to-edge layout with system bar insets; status bar hidden when the user hides it; dynamic
  island/cutout never overlaps content; keep the foreground service notification truthful while
  connected. The prototype's "Realme UI" notes are device-test guidance only and are not a
  requirement to support one vendor ROM.

## 7. Prototype boundaries and acceptance

The interactive mockup covers the 8 screens and 5 sheets with fictional data and RU/EN switching.
Its demo chat, settings toggles and copy are not proof of backend support; real session, model,
approval and host actions require the corresponding protocol APIs. Uploaded-file and terminal
surfaces follow their own security contracts in the product SPEC.

Acceptance highlights for the ported app (full checklist in Russian §10, UI-01…UI-30):

- 390 × 856 dp baseline shows Sign in and Chat without unintended scrolling; all four route
  labels are legible on the home route bar; one accent action per screen.
- RU and EN are complete for every visible string, including errors, sheets, accessibility labels
  and notifications; switching language does not lose form input or session state; the brand
  **ПУЛЬТ** / **Пульт** never translates.
- Status is always text+icon+colour; approval actions are single-shot; expired/offline states
  cannot be answered; reconnecting shows a clear state and never duplicates sends.
- Dynamic type 130%, screen reader labels, reduced motion, Android Back, edge-to-edge insets and
  dark theme are verified on a real device or emulator; no secrets or personal data appear in
  screenshots, logs or demo content.
- The design tokens in `design/assets/mockup.css` are the visual reference; `design/preview/`
  holds the reference PNGs for every screen and state in both languages.
