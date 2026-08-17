# backend/src/services/ytmusic_lookup.py
import json
import sys

from ytmusicapi import YTMusic

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"videoId": None, "title": None, "channelTitle": None}))
        return

    q = " ".join(sys.argv[1:]).strip()
    if not q:
        print(json.dumps({"videoId": None, "title": None, "channelTitle": None}))
        return

    ytmusic = YTMusic()  # no auth (personal use)

    # Try songs first, then videos as fallback
    results = ytmusic.search(q, filter="songs", limit=1)
    if not results:
        results = ytmusic.search(q, filter="videos", limit=1)

    if not results:
        print(json.dumps({"videoId": None, "title": None, "channelTitle": None}))
        return

    item = results[0]
    video_id = item.get("videoId")
    title = item.get("title")

    # artists is usually a list of {name, id}
    artists = item.get("artists") or []
    channel_title = None
    if artists and isinstance(artists, list):
        channel_title = artists[0].get("name")

    print(json.dumps({
        "videoId": video_id,
        "title": title,
        "channelTitle": channel_title
    }))

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        # return error on stderr with non-zero exit
        sys.stderr.write(str(e))
        sys.exit(1)