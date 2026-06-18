import re
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request
from datetime import datetime

app = Flask(__name__)

# Cache configuration
feed_cache = {
    "data": None,
    "last_fetched": None
}
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_content(content_html):
    """
    Parses the HTML content of a feed entry and splits it into individual updates
    grouped by heading (e.g., Feature, Fixed, Changed, Deprecated).
    """
    if not content_html:
        return []
    
    soup = BeautifulSoup(content_html, 'html.parser')
    updates = []
    
    # We want to group sibling elements following each heading (h2, h3, h4)
    current_type = "General"
    current_elements = []
    
    # Iterate through all direct children
    for child in soup.contents:
        if child.name in ['h2', 'h3', 'h4']:
            # Save the previous block if it has content
            if current_elements:
                content_str = "".join(str(el) for el in current_elements).strip()
                if content_str:
                    updates.append({
                        "type": current_type,
                        "content": content_str
                    })
                current_elements = []
            current_type = child.get_text().strip()
        else:
            current_elements.append(child)
            
    # Save the last block
    if current_elements:
        content_str = "".join(str(el) for el in current_elements).strip()
        if content_str:
            updates.append({
                "type": current_type,
                "content": content_str
            })
            
    # If no updates were parsed (perhaps no heading tags exist), return the whole content as General
    if not updates:
        updates.append({
            "type": "General",
            "content": content_html
        })
        
    return updates

def fetch_and_parse_feed(force_refresh=False):
    """
    Fetches the feed from Google Cloud and parses it.
    Uses cached data if available and not expired (cache duration 5 minutes).
    """
    global feed_cache
    now = datetime.now()
    
    if not force_refresh and feed_cache["data"] is not None:
        # Cache is valid for 5 minutes
        time_diff = now - feed_cache["last_fetched"]
        if time_diff.total_seconds() < 300:
            return feed_cache["data"], False

    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        feed = feedparser.parse(response.content)
        parsed_entries = []
        
        for entry in feed.entries:
            # Get updated date
            updated_str = entry.get("updated")
            # Parse update timestamp
            formatted_date = entry.get("title", "")
            
            # Content parsing
            content_html = ""
            if "content" in entry and entry.content:
                content_html = entry.content[0].value
            elif "summary" in entry:
                content_html = entry.summary
                
            updates = parse_release_content(content_html)
            
            parsed_entries.append({
                "id": entry.get("id", ""),
                "date": formatted_date,
                "updated": updated_str,
                "link": entry.get("link", ""),
                "updates": updates
            })
            
        feed_cache["data"] = parsed_entries
        feed_cache["last_fetched"] = now
        return parsed_entries, True
    except Exception as e:
        # Fallback to cache if request fails
        if feed_cache["data"] is not None:
            return feed_cache["data"], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        releases, fetched_fresh = fetch_and_parse_feed(force_refresh)
        return jsonify({
            "status": "success",
            "fetched_fresh": fetched_fresh,
            "last_fetched": feed_cache["last_fetched"].isoformat() if feed_cache["last_fetched"] else None,
            "data": releases
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
