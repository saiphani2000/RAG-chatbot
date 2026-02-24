# How to Implement the SupportCopilot Widget on Your Website

This guide shows how to add the **Virtual Assistant** chat widget to any website. The widget appears as a button in the corner; when visitors click it, a chat panel slides in from the right.

---

## Step 1: Get Your Widget URL and Organization ID

1. Log in to your **SupportCopilot** dashboard: `https://your-app.com` (or `http://localhost:3000` for local).
2. Go to **Settings** (sidebar).
3. In the **Embeddable widget** section you’ll see an iframe snippet. From that snippet, note:
   - **Widget URL:** `https://your-app.com/widget/YOUR_ORG_ID`
   - **Organization ID:** the long string after `/widget/` (e.g. `349f80ab-a156-4de7-9141-2c6a1e373bcb`).

You need this full URL for the next step.

---

## Step 2: Add the Widget to Your Website (iframe)

Copy one of the options below into your site’s HTML where you want the widget to appear (usually just before `</body>`).

### Option A: Fixed bottom-right (recommended, like Dell)

The widget appears as a floating button in the bottom-right corner. Clicking it opens the chat panel.

```html
<!-- SupportCopilot Virtual Assistant - paste before </body> -->
<iframe
  id="supportcopilot-widget"
  src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID"
  title="Virtual Assistant"
  style="
    position: fixed;
    bottom: 24px;
    right: 24px;
    width: 420px;
    height: 700px;
    border: none;
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
    z-index: 999999;
  "
></iframe>
```

Replace:
- `https://YOUR-APP-DOMAIN.com` → your SupportCopilot app URL (e.g. `https://support.yourcompany.com` or `http://localhost:3000` for testing).
- `YOUR_ORG_ID` → your Organization ID from Settings (e.g. `349f80ab-a156-4de7-9141-2c6a1e373bcb`).

**Local testing example:**
```html
<iframe
  src="http://localhost:3000/widget/349f80ab-a156-4de7-9141-2c6a1e373bcb"
  title="Virtual Assistant"
  style="position:fixed;bottom:24px;right:24px;width:420px;height:700px;border:none;border-radius:12px;box-shadow:0 4px 24px rgba(0,0,0,0.15);z-index:999999;"
></iframe>
```

### Option B: Inline in a section of the page

To show the widget inside a specific area (e.g. a “Support” column):

```html
<div class="support-widget-container" style="width: 420px; height: 600px; max-width: 100%;">
  <iframe
    src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID"
    title="Virtual Assistant"
    style="width: 100%; height: 100%; border: none; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);"
  ></iframe>
</div>
```

### Option C: Chat only (no built-in button) — use your own button

If you want **only the chat panel** (no SupportCopilot launcher button) so you can open it with **your own** button or link:

1. Use the **embed URL**: add `?embed=1` (or `?panelOnly=1`) to the widget URL.  
   Example: `https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID?embed=1`

2. Put that URL in an iframe and **show/hide the iframe** when the user clicks your button.

**Example: your button toggles the chat iframe**

```html
<button type="button" id="my-chat-btn" aria-label="Open chat">Chat with us</button>
<div id="chat-container" style="display: none; position: fixed; bottom: 24px; right: 24px; width: 420px; height: 600px; box-shadow: 0 4px 24px rgba(0,0,0,0.15); border-radius: 12px; overflow: hidden; z-index: 999999;">
  <iframe
    id="supportcopilot-embed"
    src="https://YOUR-APP-DOMAIN.com/widget/YOUR_ORG_ID?embed=1"
    title="Virtual Assistant"
    style="width: 100%; height: 100%; border: none;"
  ></iframe>
</div>
<script>
  (function () {
    var btn = document.getElementById('my-chat-btn');
    var container = document.getElementById('chat-container');
    if (!btn || !container) return;
    btn.addEventListener('click', function () {
      container.style.display = container.style.display === 'none' ? 'block' : 'none';
    });
    window.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'supportcopilot-close') container.style.display = 'none';
    });
  })();
</script>
```

Replace `YOUR-APP-DOMAIN.com` and `YOUR_ORG_ID` with your values. When the user clicks the close (X) inside the chat, the widget sends `supportcopilot-close` so the container can hide.

---

## Step 3: Using a Custom Domain (production)

When you deploy SupportCopilot to your own domain:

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

## Step 4: Optional – Tweak Size and Position

| Style property   | What it does                          | Example values      |
|------------------|----------------------------------------|---------------------|
| `width`          | Width of the iframe (panel is 420px)  | `420px`             |
| `height`         | Height of the chat area                | `600px`–`800px`     |
| `bottom` / `right` | Distance from corner (fixed widget)  | `24px`, `16px`      |
| `z-index`        | Stack above other elements            | `999999`            |
| `border-radius`  | Rounded corners                        | `12px`              |

The widget is designed for about **420px width**. Height can be 500px–90vh depending on your layout.

---

## Step 5: Full Example HTML Page

Minimal test page you can save as `test-widget.html` and open in a browser (use your real widget URL):

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Site - with Support Widget</title>
</head>
<body>
  <h1>Welcome to my website</h1>
  <p>Need help? Click the Virtual Assistant button in the bottom-right corner.</p>

  <!-- SupportCopilot Virtual Assistant -->
  <iframe
    src="http://localhost:3000/widget/349f80ab-a156-4de7-9141-2c6a1e373bcb"
    title="Virtual Assistant"
    style="
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 420px;
      height: 700px;
      border: none;
      border-radius: 12px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      z-index: 999999;
    "
  ></iframe>
</body>
</html>
```

Replace the `src` with your own widget URL when you go to production.

---

## Summary Checklist

1. Get **Widget URL** from Dashboard → **Settings** → Embeddable widget (`https://your-app.com/widget/YOUR_ORG_ID`).
2. Add the **iframe** to your site (before `</body>` or in a container).
3. Set **position: fixed; bottom: 24px; right: 24px;** (and size) for a floating corner widget.
4. In production, use your **HTTPS** SupportCopilot domain in `src`.

No JavaScript is required for the basic iframe embed. The widget runs entirely inside the iframe and works on any website that allows iframes.
