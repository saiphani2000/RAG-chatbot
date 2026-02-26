# How to Implement the SupportCopilot Widget on Your Website

This guide shows how to add the **Virtual Assistant** chat widget to any website. The widget appears as a compact button in the corner. When clicked, the chat panel expands **upward from the button** and the iframe resizes automatically — no fixed blank space.

---

## Step 1: Get Your Widget URL and Organization ID

1. Log in to your **SupportCopilot** dashboard: `https://your-app.com` (or `http://localhost:3000` for local).
2. Go to **Settings** (sidebar).
3. In the **Embeddable widget** section you'll see a ready-to-paste snippet including your Organization ID.
You need this full URL for the next step.


---

## Step 2: Add the Widget to Your Website

Copy the snippet below and paste it just before `</body>` on every page where the widget should appear.

### Option A: Dynamic floating widget (recommended)

The iframe starts at button height (~72 px) and **grows automatically** (up to 700 px) as the chat opens. No blank panel, no blocked clicks on your page content.

```html
<!-- SupportCopilot Virtual Assistant — paste before </body> -->
<iframe
  id="supportcopilot-widget"
  src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID"
  title="Virtual Assistant"
  style="
    position: fixed;
    bottom: 24px;
    right: 24px;
    width: 420px;
    height: 72px;
    border: none;
    border-radius: 16px;
    z-index: 999999;
    overflow: hidden;
    transition: height 0.3s ease, box-shadow 0.3s ease;
  "
></iframe>
<script>
(function () {
  var iframe = document.getElementById('supportcopilot-widget');
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'supportcopilot-resize' || !iframe) return;
    var h = Math.min(e.data.height, 700);
    iframe.style.height = h + 'px';
    iframe.style.boxShadow = h > 80
      ? '0 8px 32px rgba(0,0,0,0.18)'
      : 'none';
  });
})();
</script>
```

Replace:
- `https://YOUR-APP-DOMAIN.com` → your SupportCopilot app URL (e.g. `https://support.yourcompany.com` or `http://localhost:3000` for testing).
- `YOUR_ORG_ID` → your Organization ID from Settings (e.g. `349f80ab-a156-4de7-9141-2c6a1e373bcb`).

**Local testing example:**
```html
<iframe
  id="supportcopilot-widget"
  src="http://localhost:3000/widget/349f80ab-a156-4de7-9141-2c6a1e373bcb"
  title="Virtual Assistant"
  style="position:fixed;bottom:24px;right:24px;width:420px;height:72px;border:none;border-radius:16px;z-index:999999;overflow:hidden;transition:height 0.3s ease;"
></iframe>
<script>
(function(){
  var iframe = document.getElementById('supportcopilot-widget');
  window.addEventListener('message', function(e) {
    if (!e.data || e.data.type !== 'supportcopilot-resize' || !iframe) return;
    iframe.style.height = Math.min(e.data.height, 700) + 'px';
  });
})();
</script>
```

---

### Option B: Inline in a page section

To embed the chat panel inside a specific area (e.g. a "Support" column), use the `?embed=1` URL:

```html
<div style="width: 420px; height: 600px; max-width: 100%;">
  <iframe
    src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID?embed=1"
    title="Virtual Assistant"
    style="width: 100%; height: 100%; border: none; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);"
  ></iframe>
</div>
```

**Important:** The iframe (or its wrapper div) must have a **fixed height** (e.g. `600px` or `70vh`). That gives the chat panel a bounded area so the message list scrolls inside the widget. If the iframe has no height or only `min-height`, the chat may not show an internal scrollbar.

---

### Option C: Chat only — use your own button
2. Put that URL in an iframe and **show/hide the iframe** when the user clicks your button.

**Example: your button toggles the chat iframe**

If you want **only the chat panel** (no built-in launcher) so you can trigger it with your own button:

```html
<button id="my-chat-btn">Chat with us</button>

<div id="chat-container" style="display:none;position:fixed;bottom:24px;right:24px;width:420px;height:600px;box-shadow:0 4px 24px rgba(0,0,0,0.15);border-radius:12px;overflow:hidden;z-index:999999;">
  <iframe
    id="supportcopilot-embed"
    src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID?embed=1"
    title="Virtual Assistant"
    style="width:100%;height:100%;border:none;"
  ></iframe>
</div>

<script>
(function () {
  var btn = document.getElementById('my-chat-btn');
  var container = document.getElementById('chat-container');
  btn.addEventListener('click', function () {
    container.style.display = container.style.display === 'none' ? 'block' : 'none';
Replace `YOUR-APP-DOMAIN.com` and `YOUR_ORG_ID` with your values. When the user clicks the close (X) inside the chat, the widget sends `supportcopilot-close` so the container can hide.

  });
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'supportcopilot-close') container.style.display = 'none';
  });
})();
</script>
```
1. Replace every `https://YOUR-APP-DOMAIN.com` (or localhost) with that domain, e.g. `https://support.yourcompany.com`.
2. Ensure your SupportCopilot app is served over **HTTPS** so embedded iframes work on HTTPS sites (browsers block mixed content).

Example for production:
```html
<iframe
  src="https://support.yourcompany.com/widget/349f80ab-a156-4de7-9141-2c6a1e373bcb"
  ...
></iframe>
```


---

## Step 3: Using a Custom Domain (production)

1. Replace every `https://YOUR-APP-DOMAIN.com` (or `localhost:3000`) with your deployed domain, e.g. `https://support.yourcompany.com`.
2. Ensure your SupportCopilot app is served over **HTTPS** — browsers block mixed-content iframes.

---

## Step 4: How dynamic sizing works

The widget uses `postMessage` to tell the parent page its current height:

| Event | What triggers it | `height` value sent |
|---|---|---|
| Page load | Widget initialises | ~72 px (button only) |
| User opens chat | Button click | ~430 px (welcome screen) |
| Messages grow | Each reply | up to 700 px |
| User closes chat | Close / minimise | ~72 px (button only) |

The `<script>` in Option A listens for these events and updates `iframe.style.height` with a smooth CSS transition.

---

## Step 5: Tweaking size and position

| Style property | What it does | Recommended |
|---|---|---|
| `width` | Iframe width (panel is 420 px) | `420px` |
| `height` (initial) | Starting height (button size) | `72px` |
| `max height cap` (in script) | Maximum panel height | `700` (px) |
| `bottom` / `right` | Corner offset | `24px` |
| `z-index` | Stack above other elements | `999999` |
| `transition` | Smooth resize animation | `height 0.3s ease` |

---

## Step 6: Full Example HTML Page

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Site — with Support Widget</title>
</head>
<body>
  <h1>Welcome to my website</h1>
  <p>Need help? Click the Virtual Assistant button in the bottom-right corner.</p>

Replace the `src` with your own widget URL when you go to production.

  <!-- SupportCopilot Virtual Assistant -->
  <iframe
    id="supportcopilot-widget"
    src="http://localhost:3000/widget/349f80ab-a156-4de7-9141-2c6a1e373bcb"
    title="Virtual Assistant"
    style="position:fixed;bottom:24px;right:24px;width:420px;height:72px;border:none;border-radius:16px;z-index:999999;overflow:hidden;transition:height 0.3s ease;"
  ></iframe>
  <script>
No JavaScript is required for the basic iframe embed. The widget runs entirely inside the iframe and works on any website that allows iframes.

  (function(){
    var iframe = document.getElementById('supportcopilot-widget');
    window.addEventListener('message', function(e) {
      if (!e.data || e.data.type !== 'supportcopilot-resize' || !iframe) return;
      iframe.style.height = Math.min(e.data.height, 700) + 'px';
      iframe.style.boxShadow = e.data.height > 80 ? '0 8px 32px rgba(0,0,0,0.18)' : 'none';
    });
  })();
  </script>
</body>
</html>
```

---

## Summary Checklist

1. Get **Widget URL** from Dashboard → **Settings** → Embeddable widget.
2. Paste the **iframe + script** snippet before `</body>`.
3. Set `height: 72px` as the initial iframe height — the script grows it automatically.
4. In production, use your **HTTPS** SupportCopilot domain in `src`.
