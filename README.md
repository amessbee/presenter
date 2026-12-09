# Presenter

Presenter runs interactive course slides, a visual slide editor, pen and
highlighter tools, tablet controls, replay, and PDF export. Each course keeps
its own slides, assets, and pinned Presenter version.

## Create a course

Use Node 22.13 or newer, npm, and Git on macOS or Linux.

    npx @amessbee/presenter@1.0.1 create graph-ml "Graph Machine Learning" "Instructor"
    cd graph-ml
    npm install
    npm run dev

Open the URL printed by the server. Open /editor to edit the course files.
Commit the resulting package-lock.json and use npm ci on subsequent checkouts.

## Teach and author

    npm run lecture:new -- 02 "Node features"
    npm run build
    npm run present
    npm run export:pdf -- 01

Custom TSX slides can import the shared player types and layouts from
../../authoring in a lecture directory. Course settings live in data/course.json
and the lecture catalog lives in data/lectures.json. Keep the course ID stable
to preserve saved annotations.

## Upgrade an existing Presenter course

    npm install --save-exact @amessbee/presenter@1.0.1
    npm run postinstall

Install Chromium with npx playwright install chromium if PDF export cannot
locate a browser. Tablet pairing uses the local presentation server.
