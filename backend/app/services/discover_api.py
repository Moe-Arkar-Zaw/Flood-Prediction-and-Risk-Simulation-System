from playwright.sync_api import sync_playwright
import json

URL = "https://publicinfobanjir.water.gov.my/aras-air/data-paras-air/?state=KDH&lang=en"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)  # headless = True avoids detection
    page = browser.new_page()

    # Capture all network responses
    def log_response(response):
        try:
            ct = response.headers.get("content-type", "")
            if "application/json" in ct:
                text = response.text()
                # Filter only likely water-level JSON
                if "station" in text.lower() or "paras-air" in text.lower():
                    print("\n🔥 POTENTIAL DATA JSON 🔥")
                    print("URL:", response.url)
                    data = response.json()
                    print(json.dumps(data, indent=2)[:1000])
        except:
            pass

    page.on("response", log_response)

    page.goto(URL)
    page.wait_for_timeout(10000)  # 10 seconds to load JS & API
    browser.close()
