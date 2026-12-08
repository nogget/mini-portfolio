# nogget.github.io

My portfolio site, live at **https://nogget.github.io/**.

It opens in a late-90s bedroom at night, lit mostly by the monitor. Click the beige CRT on the desk and the camera zooms into the screen: BIOS text, a "Starting Nogget XP" bar, an XP-style welcome screen (the password is on the sticky note), and then an XP-style desktop with my resume, projects, My Computer, Control Panel, Internet Explorer, Minesweeper, and a few secrets. On phones it skips the room and opens straight to the desktop. If you just want to read, the **Skip to plain portfolio** link on the first screen goes to a normal HTML version of the same content.

- Featured case study: [Cougar Electric: technician map and work forms](https://nogget.github.io/projects/cougar-electric.html)
- Plain portfolio: [nogget.github.io/#recruiter](https://nogget.github.io/#recruiter)

## How it's built

Plain HTML, CSS and JavaScript. No frameworks, no build step, no external files (no CDNs, web fonts or trackers).

The main rule: **every piece of content exists as real HTML first.** The animated desktop copies its text from the plain portfolio when a window opens, so there is only one place to edit. With JavaScript turned off, the room is a still picture, the monitor is a link to the plain portfolio, and everything is still readable.

```
.
├── index.html                  room scene (inline SVG) + plain portfolio sections
├── projects/
│   └── cougar-electric.html    full case study (static HTML)
├── css/
│   ├── site.css                plain portfolio and case study styles
│   └── room.css                room scene + XP desktop styles
├── js/
│   ├── main.js                 room parallax, zoom, boot/login, desktop, windows, easter eggs
│   └── case-demo.js            small map + estimate demos on the case study page
├── assets/favicon.svg
├── 404.html
├── README.md
└── .gitignore
```

### Things worth knowing

- **The room** is one SVG with `preserveAspectRatio="xMidYMid slice"`, so it fills any screen without JavaScript. `main.js` adjusts the `viewBox` so the monitor stays fully visible on tall phones.
- **Look around:** mouse movement on desktop, drag on touch screens, and device tilt on phones (iPhones show a "Tilt to look around" button, because iOS asks for permission first).
- **Zoom:** clicking the monitor measures the screen's position on the page and scales the whole SVG so the screen fills the window, then the desktop fades in on top.
- **Windows** are draggable by the title bar, can be minimized, maximized (double-click the title bar) and closed, and the one you click always comes to the front. On small screens they open full size.
- **Phones** (700px wide or less) open straight to the desktop. The room is still there behind it (tap **Room** in the taskbar) with fewer props.
- **Reduced motion:** if your system has "reduce motion" on, there is no parallax, no boot animation, no zoom animation, and no falling stars. You go straight to the login screen.
- The art in the room (posters, avatar, the Nugget helper, icons, wallpaper) is original SVG/CSS. No Microsoft logos, Bliss photo or Clippy were used.

### Easter eggs

- **Nugget**, the chicken nugget helper, shows up a few seconds after you log in. Click him for tips.
- **Start ▸ Run...** takes commands: `help`, `whoami`, `cmd`, `defrag`, `calc`, `sudo hire aya`, and a few more that aren't listed.
- **Command Prompt** (Start ▸ All Programs ▸ Accessories) understands `dir`, `type about_me.txt`, `ver`, and everything Run does.
- **Control Panel** changes the wallpaper, and "Add or Remove Programs" won't let you remove anything.
- **download_more_ram.exe** on the desktop. Go on.
- **Minesweeper** is on the desktop and in Start ▸ All Programs ▸ Games.
- **Konami code** (↑ ↑ ↓ ↓ ← → ← → B A) works in the room or on the desktop.
- **Turn Off Computer** really turns it off (watch the screen).
- Don't empty the **Recycle Bin**.

## Run it locally

No install needed. Any static file server works:

```bash
git clone https://github.com/nogget/nogget.github.io.git
cd nogget.github.io
python -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works; only the in-desktop browser behaves a little differently on `file://`.

## Before publishing: replace the placeholders

The email address is a placeholder on purpose: `[YOUR_EMAIL]`. Change it in **both** places:

1. `js/main.js`, the `CONFIG` object at the top (`email`).
2. `index.html`, which has the same value so the page works without JavaScript.

From Git Bash, in the repo folder:

```bash
grep -rl "\[YOUR_EMAIL\]" . | xargs sed -i 's/\[YOUR_EMAIL\]/your.real@email.com/g'
grep -rn "YOUR_EMAIL\|PLACEHOLDER" .
```

The second command should only list the `[PLACEHOLDER: screenshot]` boxes on the case study page. To fill those, save the screenshots under `assets/cougar/` with the file names shown in each box, then replace each `<div class="shot-ph">...</div>` with an `<img>` (the comment above them in `projects/cougar-electric.html` has the exact line).

The login password (shown on the sticky note) is `CONFIG.password` in `js/main.js`. If you change it, the sticky note in the room updates automatically.

## Deploy

1. Push to the `main` branch of `nogget/nogget.github.io`.
2. On GitHub: **Settings ▸ Pages ▸ Build and deployment**: Source "Deploy from a branch", Branch `main`, folder `/ (root)`.
3. Wait a minute or two and open https://nogget.github.io/ in a private window. Click every link.

## Credits

Everything on the site is written and drawn for this portfolio. Code excerpts on the case study page come from the [Cougar Electric team repo](https://github.com/Hameazy/Cougar-Electric-Mobile-App), and each one links to the commit it came from.
