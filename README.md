# BigQuery Release Notes Explorer

A premium, interactive web application built with Python Flask, Vanilla CSS, and JavaScript. It fetches, parses, and formats the Google Cloud BigQuery XML release notes feed into a clean, modern, dark-themed dashboard.

---

## ✨ Features

- **Live Feed Fetching**: Pulls live data directly from the official BigQuery Atom release feed.
- **Node-based Parse Separation**: Cleans up and segments grouped daily updates using BeautifulSoup to group contents by type (e.g. *Feature*, *Fixed*, *Changed*, *Deprecated*).
- **In-Memory Caching**: Implements a robust 5-minute memory cache to ensure high-performance page loads and prevent rate limits.
- **Interactive Control Panel**: Immediate client-side search indexing and category filters.
- **Aggregate Analytics Strip**: A header panel displaying real-time metrics for total updates, features, bug fixes, and general changes.
- **Dashboard Aesthetics**: Sleek dark mode design with glassmorphic cards, timeline connectors, and customized styles for HTML code blocks, lists, and links.

---

## 🛠️ Technology Stack

- **Backend**: Python 3, Flask, `requests`, `feedparser`, `beautifulsoup4`
- **Frontend**: Vanilla HTML5, CSS3 (CSS Variables, Flexbox, CSS Grid), Vanilla ES6 JavaScript
- **Icons**: FontAwesome 6

---

## 📂 Project Structure

```
├── app.py                  # Main Flask application & parsing controller
├── templates/
│   └── index.html          # Web page skeleton & DOM structure
├── static/
│   ├── css/
│   │   └── style.css       # Custom dark theme stylesheet
│   └── js/
│       └── main.js         # Fetch client, filters, and dashboard metrics
├── requirements.txt        # Frozen Python package requirements
└── .gitignore              # Configured Git tracking exclusions
```

---

## 🚀 Setup & Installation

### Prerequisites
Make sure you have Python 3 installed on your system.

### 1. Clone the repository
```bash
git clone https://github.com/piyush80joshi/piyush-event-talks-app.git
cd piyush-event-talks-app
```

### 2. Set up a virtual environment
**On Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
**On macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the application
```bash
python app.py
```
Open your browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## ⚙️ How it Works

1. On load, the browser sends a request to `/api/releases`.
2. Flask check if the XML feed is cached and valid. If expired or empty, it downloads `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
3. BeautifulSoup parses the HTML block, breaking it down into distinct categories matching header items like `<h3>Feature</h3>` and `<h3>Fixed</h3>`.
4. The frontend (`main.js`) calculates statistics and processes search queries/filters dynamically inside the browser.
5. Clicking the **Refresh** button bypasses the cache (`/api/releases?refresh=true`) to fetch the most up-to-date feed live from Google Cloud.
