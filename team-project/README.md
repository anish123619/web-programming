# Gaze 💬 Let's get connected

**Real-time chat, calls, stories and polls for friends and groups.** Gaze is a web chat app that runs in the browser on phones and laptops. You can message friends, make voice and video calls, share 24-hour stories, run polls in group chats and make the app your own with themes, all synced live through Firebase.

![Firebase](https://img.shields.io/badge/Firebase-Realtime%20Database-FFCA28?logo=firebase&logoColor=black)
![WebRTC](https://img.shields.io/badge/WebRTC-voice%20%26%20video-333333?logo=webrtc&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap-4.6-7952B3?logo=bootstrap&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-222222?logo=github&logoColor=white)

**🔗 Live site:** https://anish123619.github.io/web-programming/team-project/team-project.html

---

## 📖 Table of Contents
- [Peer Review in 2 Minutes](#-peer-review-in-2-minutes)
- [Project Proposal](#-project-proposal)
- [Screenshots](#-screenshots)
- [Overview & The Problem It Solves](#-overview--the-problem-it-solves)
- [Key Features](#-key-features)
- [Team & Responsibilities](#-team--responsibilities)
- [Technology Stack](#%EF%B8%8F-technology-stack)
- [Project Architecture & Directory Tour](#-project-architecture--directory-tour)
- [Getting Started (Local Development)](#-getting-started-local-development)
- [Firebase Setup & Configuration](#%EF%B8%8F-firebase-setup--configuration)
- [Database Structure](#%EF%B8%8F-database-structure)
- [Security & API Keys (Why Keys Are Not Hidden)](#-security--api-keys-why-keys-are-not-hidden)
- [Deployment](#-deployment)
- [Design System & Aesthetic Guidelines](#-design-system--aesthetic-guidelines)
- [Contributing & Git Workflow](#-contributing--git-workflow)
- [Known Limitations & Future Work](#%EF%B8%8F-known-limitations--future-work)

---

## 🧪 Peer Review in 2 Minutes

Gaze is a chat app, so you need **two accounts** to try it properly. No real email is needed for sign-up.

1. Open the [live site](https://anish123619.github.io/web-programming/team-project/team-project.html) and **Sign Up** with any email (e.g. `reviewer1@test.com`) and a 6+ character password.
2. Open a **private/incognito window** and sign up a second account (e.g. `reviewer2@test.com`).
3. In account 1, open **People**, search for account 2 and send a **friend request**. Accept it in account 2.
4. Send a **message**, a **photo** and a **voice message**. The other window updates instantly.
5. Create a **group**, then post a **poll** in it and vote from both accounts.
6. Post a **story** and check who viewed it.
7. Open **Settings**: try the 5 **themes** and **dark mode**, edit your **profile**, then **Log out**.
8. Optional: start a **voice or video call** between the two windows (allow microphone/camera).

> Tip: on a phone, everything above works in the same way. The layout adapts to small screens.

---

## 📝 Project Proposal

**Team 12** · K0126002 Web Programming, Fall 2026 · Gachon University
**Live site:** https://anish123619.github.io/web-programming/team-project/team-project.html
**Repository:** https://github.com/anish123619/web-programming

### Team
| Member | Student ID | Responsible for |
|---|---|---|
| **Neupane Sushant** | 202637472 | CSS styling and user interface design. Focused on making the website visually attractive and user-friendly. |
| **Tamang Anish** | 202637595 | Real-time chat and social features. Responsible for the messaging system and social interactions. |
| **Bohara Vishal** | 202637594 | User authentication and database management. Responsible for user accounts and storing information. |
| **Khadka Satkar** | 202637619 | HTML structure and website layout. Responsible for building the basic structure of the website. |
| **Rawat Iman Singh** | 202637455 | Video calling and system integration. Responsible for video communication and connecting the different parts. |

### Project concept
Gaze is a real-time chat web app in the style of Messenger. Users sign up, add friends, chat one-on-one or in groups, and call each other with voice or video. They can also post stories, run polls and personalise the app. Because everything is saved to the user's account in Firebase, chats, friends and settings follow them from phone to laptop.

### The problem it solves
- **Talking to friends usually means installing an app.** Gaze runs in any modern browser with nothing to install, on phones and computers.
- **Chats should feel instant.** With the Firebase Realtime Database, messages, typing indicators, read receipts and online status update live on every device, without refreshing.
- **Text alone isn't enough.** Photos, voice messages, voice and video calls, stories and polls all live in the same place.
- **Privacy matters.** Users decide who sees that they're online or have read a message, and they can block people. Database security rules make sure people only read the chats they belong to.

### Target users
Students, friends and small groups, such as class project teams, who want a simple and good-looking way to chat, call and plan together.

### Core features
| Feature | What it does | Priority |
|---|---|---|
| Accounts | Sign up and log in with email and password, with a welcome screen for new users | MVP |
| Friends | Find people, send, cancel, accept or decline friend requests | MVP |
| One-on-one and group chats | Real-time messages with typing indicators and read receipts | MVP |
| Photos | Send photos in chats (compressed in the browser) | MVP |
| Video calls | One-on-one video calls with WebRTC | MVP |
| Online status | "Online" or "Last seen" for each friend | MVP |
| Voice messages and voice calls | Record and send voice clips, and make voice-only calls | Bonus |
| Replies, forwarding, reactions | Reply (or swipe to reply), forward, edit, delete and react to messages | Bonus |
| Stories | 24-hour photo stories for friends, with views and replies | Bonus |
| Polls | Live polls in group chats, single or multiple answers | Bonus |
| Group admin tools | Rename, group photo, add and remove members, make admins | Bonus |
| Profiles | Profile page with cover photo, bio and details | Bonus |
| Settings and privacy | Active status, read receipts, blocking, sounds, text size, change password | Bonus |
| Themes | 5 themes plus dark mode | Bonus |
| Pin, mute, archive | Organise the chat list | Bonus |
| Forgot password | Password reset by email | Bonus |



## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="screenshots/welcome.png" width="230" alt="Welcome screen for new users"><br><sub>Welcome screen</sub></td>
    <td align="center"><img src="screenshots/chats.png" width="230" alt="Chat list with stories"><br><sub>Chats + stories</sub></td>
    <td align="center"><img src="screenshots/chat.png" width="230" alt="A conversation"><br><sub>Chatting</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/story.png" width="230" alt="Viewing a story"><br><sub>Stories</sub></td>
    <td align="center"><img src="screenshots/poll.png" width="230" alt="A poll in a group chat"><br><sub>Group polls</sub></td>
    <td align="center"><img src="screenshots/call.png" width="230" alt="Voice call screen"><br><sub>Voice call</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/profile.png" width="230" alt="Profile page"><br><sub>Profiles</sub></td>
    <td align="center"><img src="screenshots/settings.png" width="230" alt="Settings"><br><sub>Settings</sub></td>
    <td></td>
  </tr>
</table>

**5 themes:** Sunset, Ocean, Forest, Midnight and Classic

<img src="screenshots/themes.png" alt="The five themes and the theme picker">

<sub>Preview screenshots taken with test accounts. Icons are not shown in these previews.</sub>

---

## 💡 Overview & The Problem It Solves

Keeping in touch with friends and teammates often means jumping between apps: one for messages, another for calls, another for sharing what you're up to. Many of these need to be installed, and group plans get lost in long threads.

Gaze brings it together in one browser app:

- **Instant conversations.** Messages, reactions, typing indicators, read receipts and online status update live on every device through the Firebase Realtime Database.
- **Talk your way.** Text, photos, voice messages, voice calls and video calls.
- **Share and decide together.** 24-hour stories for friends, and live polls to settle group decisions like "When do we meet?".
- **Your space, your rules.** Themes, dark mode and text size, plus privacy controls for active status, read receipts and blocking.
- **Works everywhere.** Phones, tablets and laptops, with the same account and data on each.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 💬 **Real-time chat** | One-on-one and group chats with instant delivery, typing indicators and "✓ Sent / ✓ Seen" receipts ("Seen by …" in groups). |
| 📷 **Photos & 🎤 voice messages** | Photos are resized in the browser before sending. Voice messages record up to 1 minute and play back with a progress bar. |
| ↩️ **Replies, forwarding & reactions** | Reply to a message (or swipe right on a phone), jump to the original, forward to other chats, edit, delete for everyone, and react with 👍 ❤️ 😂 😮 😢 🙏. |
| 📞 **Voice & video calls** | One-on-one WebRTC calls with mute, camera on/off and camera switching, a call timer, ringing, and call logs in the chat ("📞 Voice call · 2:31"). Optional TURN relay for difficult networks. |
| ⭕ **Stories** | 24-hour photo stories with captions, visible to friends only. Progress bars, tap to skip, hold to pause, replies that arrive in the chat, and a "Viewed by" list for your own stories. |
| 📊 **Polls** | Group chat polls with 2–6 options, single or multiple answers, and live vote bars and counts. |
| 👥 **Groups & admin tools** | Create groups, rename them, set a group photo, add or remove members, make admins, and see changes as system messages ("Babu added Eli"). |
| 📌 **Pin, mute & archive** | Long-press or right-click a chat to pin it to the top, mute notifications or archive it. |
| 👤 **Profiles** | Cover photo, profile photo, bio, where you live, work and study, birthday, friend and mutual friend counts, and joined date. Message, call, unfriend or block from the profile. |
| ⚙️ **Settings & privacy** | Active status, read receipts, blocked users, message sounds, notifications, text size and change password. |
| 🎨 **Themes** | Sunset, Ocean, Forest, Midnight and Classic, plus dark mode. Your choice is saved to your account. |
| 👋 **Welcome & onboarding** | New users get a welcome screen with a getting-started checklist and people to add. |
| 🔑 **Forgot password** | Reset link sent by email through Firebase Authentication. |
| 📝 **Public notes** | Short notes everyone can see, which disappear after 24 hours. |

---

## 👥 Team & Responsibilities

Gaze was built by a 5-person team. Each member owned one part of the app:

| Member | Role & Module | Responsibilities | Main parts |
|---|---|---|---|
| **Neupane Sushant** - 202637472 | UI Design & Styling | CSS styling and user interface design, making the website visually attractive and user-friendly. | `style1.css`, `css/` (themes, welcome, components, profile & settings, stories & polls, calls) |
| **Tamang Anish** - 202637595 | Real-time Chat & Social Features | The messaging system and social interactions. | `js/chat.js`, `js/chat-list.js`, `js/people.js`, `js/groups.js`, `js/stories.js`, `js/polls.js`, `js/notes.js` |
| **Bohara Vishal** - 202637594 | Authentication & Database | User accounts and storing information. | `js/app.js` (sign up, login, password reset, session), `js/settings.js`, `js/profile.js`, `database.rules.json` |
| **Khadka Satkar** - 202637619 | HTML Structure & Layout | Building the basic structure of the website. | `team-project.html` (views, modals and overlays), `js/helpers.js` |
| **Rawat Iman Singh** - 202637455 | Video Calling & Integration | Video communication and connecting the different parts. | `js/calls.js`, `js/voice.js`, `js/notifications.js`, `js/config.js`, `js/main.js` |

---

## 🛠️ Technology Stack

- **Frontend core:** plain HTML5 and vanilla JavaScript, with no framework or build step
- **Styling:** custom CSS (`style1.css` plus theme styles), Bootstrap 4.6 for modals, Font Awesome 5 icons, Google Fonts (Poppins)
- **Authentication:** Firebase Authentication (email and password, password reset emails)
- **Database:** Firebase Realtime Database (live NoSQL database)
- **Calls:** WebRTC peer-to-peer audio and video, with signalling through Firebase and optional TURN servers from Metered
- **Media:** Canvas (image resizing) and MediaRecorder (voice messages) browser APIs
- **Hosting:** GitHub Pages

---

## 📁 Project Architecture & Directory Tour

Gaze is a single-page app: all views (login, chats, chat window, profile, calls) live in `team-project.html` and switch without reloading. The styles and the JavaScript are split into small files by feature.

```
web-programming/
└── team-project/
    ├── team-project.html        # Page structure: views, modals and overlays (no inline code)
    ├── style1.css               # Base styles
    ├── css/
    │   ├── components.css       # Message extras, chat options, group admin, forgot password
    │   ├── welcome.css          # Welcome screen for new users
    │   ├── themes.css           # 5 themes, dark mode, theme picker
    │   ├── profile-settings.css # Settings, profile page, edit profile, blocked chats
    │   ├── stories-polls.css    # Stories bar and viewer, polls
    │   └── calls.css            # Voice call screen
    ├── js/
    │   ├── config.js            # Firebase config, TURN link, reactions, themes  ← settings you may change
    │   ├── helpers.js           # Shared helpers: avatars, dates, image resizing
    │   ├── app.js               # Core: startup, login/sign-up, password reset, session, navigation, rendering
    │   ├── chat-list.js         # Chat list, welcome screen, pin / mute / archive
    │   ├── people.js            # Friend requests, people search, friends list
    │   ├── groups.js            # Groups and admin tools
    │   ├── notifications.js     # Unread counts, toasts, desktop notifications
    │   ├── chat.js              # Chat window: messages, replies, reactions, receipts, forwarding, sending
    │   ├── profile.js           # Profile pages and edit profile
    │   ├── settings.js          # Privacy, sounds, text size, blocking, change password
    │   ├── stories.js           # Stories
    │   ├── polls.js             # Group polls
    │   ├── notes.js             # Public notes
    │   ├── voice.js             # Voice message recording
    │   ├── calls.js             # Voice and video calls (WebRTC + TURN)
    │   └── main.js              # Starts the app
    ├── Gaze_ logo.webp          # Logo (also the favicon)
    ├── database.rules.json      # Firebase Realtime Database security rules
    ├── project-details.html     # Project details page
    ├── style.css                # Styles for project-details.html
    ├── README.md                # This file
    └── screenshots/             # Images used in this README
```

### How the JavaScript fits together
- **One shared `app` object.** `js/app.js` creates it with the core features. Each feature file then adds its own functions with `Object.assign(app, { ... })`, so every part can use the others through `this`.
- **Load order matters.** `team-project.html` loads the scripts in this order: `config.js` → `helpers.js` → `app.js` → the feature files → `voice.js` → `calls.js` → `main.js`. `main.js` calls `app.init()` last, once everything is loaded.
- **No build step.** These are plain `<script>` files, so the site runs on GitHub Pages as-is.

---

## 🚀 Getting Started (Local Development)

The microphone and camera (voice messages and calls) only work over **https://** or **localhost**, so serve the folder with a local web server instead of double-clicking the file.

**Option 1: VS Code Live Server (easiest)**
1. Install the **Live Server** extension in Visual Studio Code.
2. Right-click `team-project/team-project.html` and choose **Open with Live Server**.

**Option 2: Node**
```bash
git clone https://github.com/anish123619/web-programming.git
cd web-programming
npx serve team-project
```
Then open the address printed in the terminal and add `/team-project.html`.

**Option 3: Python**
```bash
cd web-programming/team-project
python -m http.server 8000
```
Then open http://localhost:8000/team-project.html

---

## ⚙️ Firebase Setup & Configuration

To run Gaze on your own Firebase project:

1. Create a project in the [Firebase Console](https://console.firebase.google.com).
2. **Authentication → Sign-in method:** enable **Email/Password**.
3. **Realtime Database:** create a database.
4. **Realtime Database → Rules:** paste the contents of `database.rules.json` and click **Publish**.
5. **Project settings → Your apps:** add a **Web app** and copy its config into `firebaseConfig` in `js/config.js`:
   ```js
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT.firebasestorage.app",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```
6. **Authentication → Templates** (optional): customise the password reset email.

### Optional: TURN server for reliable calls
Direct WebRTC calls can fail on mobile data and some school or office Wi-Fi. A TURN server relays the call when a direct connection isn't possible.
1. Create a free account at [Metered Open Relay](https://www.metered.ca/tools/openrelay/).
2. Copy your app name and TURN API key from the dashboard.
3. Set this line in `js/config.js`:
   ```js
   const TURN_CREDENTIALS_URL = 'https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=YOUR_API_KEY';
   ```
If it's empty or the request fails, calls still try a direct connection.

---

## 🗂️ Database Structure

| Path | What's stored |
|---|---|
| `users/{uid}` | name, photo, cover, bio, details, theme, joined date |
| `presence/{uid}` | online / last seen |
| `friends`, `friendRequests`, `sentRequests` | friendships and requests |
| `chats/{chatId}` | messages, reactions, poll votes, typing, seen |
| `userChats/{uid}` | each person's chat list (preview, unread count) |
| `groups/{groupId}` | name, photo, members, admins |
| `userGroups/{uid}` | the groups each person belongs to |
| `stories/{uid}`, `storyViews/{uid}` | stories and who viewed them |
| `calls`, `incomingCalls` | call signalling |
| `public_notes` | 24-hour public notes |
| `settings/{uid}`, `chatSettings/{uid}` | private settings, blocked users, pinned/muted/archived chats |

---

## 🔐 Security & API Keys (Why Keys Are Not Hidden)

You may notice that keys are written directly in `js/config.js` instead of a hidden `.env` file. This is intentional and standard for a front-end-only app:

### 1. Firebase client configuration
- **Browser-facing identifiers, not secrets.** The values in `firebaseConfig` (`apiKey`, `projectId`, `appId` and so on) identify the Firebase project. Without a server of our own, the browser has to receive them to connect, so anyone can see them in the page source.
- **Security comes from the database rules.** These keys don't give admin access. `database.rules.json` enforces, among other things, that:
  - only signed-in users can use the database
  - people can only write their own profile, presence and settings
  - only the people in a chat can read or send messages in it
  - friendships need a pending friend request
  - only group admins can rename a group or change its members
  - only the caller and the person being called can touch a call
- **Passwords are handled by Firebase Authentication.** They are never stored in our database.

### 2. TURN API key (Metered)
- If a TURN link is set, its API key is visible in the page too, because the browser requests the TURN credentials directly. The key can only fetch TURN relay access on the free plan, which has a monthly limit, and it can be replaced in the Metered dashboard at any time.

### 3. Media
- Photos, voice messages and stories are stored in the Realtime Database, so the same security rules protect them. Stories can only be read by the owner's friends.

---

## 🌐 Deployment

Gaze is hosted on **GitHub Pages** from the `web-programming` repository:

1. Push changes to the `main` branch.
2. GitHub Pages rebuilds the site automatically. You can watch it under the repo's **Actions** tab.
3. After 1–2 minutes, open the live site and hard refresh (**Ctrl+Shift+R**) to load the newest version.

Firebase settings, like the security rules and email templates, are changed separately in the Firebase Console.

---

## 🎨 Design System & Aesthetic Guidelines

- **Typography:** Poppins (400, 500, 600) from Google Fonts.
- **Icons:** Font Awesome 5.
- **Themes:** each theme is a set of CSS variables (`--gaze-gradient`, `--gaze-bubble`, `--gaze-accent`) on the `<html>` element:

  | Theme | Colours |
  |---|---|
  | Sunset (default) | purple `#6a5cff` → pink `#ec4899` → orange `#f59e0b` |
  | Ocean | sky `#38bdf8` → blue `#2563eb` → teal `#14b8a6` |
  | Forest | green `#4ade80` → `#16a34a` → teal `#0d9488` |
  | Midnight | navy `#0f172a` → indigo `#1e1b4b` → violet `#4c1d95` |
  | Classic | plain white, the original look |

- **Dark mode:** every theme has a darker version, switched with `data-theme="dark"`.
- **Glass cards:** chat rows, settings groups and profile cards use frosted white cards (`--glass`) with 16px rounded corners and soft shadows, so text stays readable on top of the gradients.
- **Messages:** your messages use the theme's bubble gradient with white text, and other people's messages use frosted white bubbles.
- **Accessibility:** text size setting (Small, Medium, Large), welcome-screen animations turned off for users who prefer reduced motion, and tooltips on icon buttons.

---

## 🤝 Contributing & Git Workflow

1. **Pull first:** run `git pull` before you start, so you have your teammates' latest changes.
2. **Work on your part:** keep changes focused on your own module (see [Team & Responsibilities](#-team--responsibilities)).
3. **Test locally** with Live Server, using two browsers or accounts for chat and call features.
4. **Commit with a clear message:**
   ```bash
   git add team-project
   git commit -m "Add polls to group chats"
   git push
   ```
5. **Check the live site** after GitHub Pages updates, and tell the team what changed.
6. **Database rules:** if a feature saves data in a new place, update `database.rules.json` and publish it in the Firebase Console.

---

## ⚠️ Known Limitations & Future Work
- **Media storage:** photos, voice messages and stories are stored in the database as text (base64). This keeps setup simple but makes busy chats slower. Next step: Firebase Storage.
- **Message history:** chats load the latest 100 messages. Next step: "load older messages" and search.
- **Notifications:** only while Gaze is open in a tab. Next step: push notifications and installing Gaze on the home screen.
- **Calls:** one-on-one only. Group calls would need a media server.
- **Blocking:** enforced in the app. Messages that a blocked person already sent stay visible in the chat history.

---

Made by **Team 12** for **K0126002 Web Programming**, Fall 2026 · Gachon University.
