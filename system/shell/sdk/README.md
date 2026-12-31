# TriOS SDK — make your HTML apps part of TrimangeesOS Max

Put this line in your app's HTML:

    <script src="/sdk/tri.js"></script>

Then use `TriOS` in your JavaScript (every call gives back a promise, so use `await`):

| What you want | Code |
|---|---|
| Save something (kept on the pendrive, separate for each app and account) | `await TriOS.store.set('score', 10)` |
| Load it again | `const s = await TriOS.store.get('score', 0)` |
| Show a notification | `TriOS.notify('Title', 'Message')` |
| Get the weather the OS already has | `const w = await TriOS.weather()` |
| Which clouds to look for | `const sky = await TriOS.sky()` |
| Who is signed in | `const name = await TriOS.user()` |
| Read / write a file | `await TriOS.fs.read('/Users/Adithya/Documents/a.txt')`, `TriOS.fs.write(path, text)` |
| Let the user pick a file | `const path = await TriOS.fs.pick({ filter: ['png', 'jpg'] })` |
| Save a file to Downloads | `TriOS.fs.save('report.csv', text)` |
| Open another app | `TriOS.open('atlas', { cloud: 'Cumulus' })`, `TriOS.open('lib:haildodge')` |
| Send a mail (the user confirms) | `TriOS.mail.send({ to: ['Tarun'], subject: 'Hi', body: 'Look up!' })` |
| Run a TriShell command (the user allows it once) | `const out = await TriOS.run('ls Documents')` |
| Share (mail, TriKeep, copy, file) | `TriOS.share({ title: 'Storm!', text: '...' })` |
| Read text aloud | `TriOS.speak('Hello')` |
| Change the window title | `TriOS.title('Level 2')` |
| React to new weather or theme changes | `TriOS.on('weather', w => ...)`, `TriOS.on('theme', t => ...)` |

Outside TrimangeesOS (opened in Chrome) the same code still runs: `store` uses localStorage
and the weather comes straight from open-meteo.

Try it: TriCode → Starter projects → **My first TriOS app**, then **Install as app**.
