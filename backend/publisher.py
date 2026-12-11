import os


class Publisher:
    """Publish clips only through configured, implemented integrations."""

    def __init__(self):
        self.youtube_creds = os.getenv("YOUTUBE_CREDS")
        self.insta_username = os.getenv("INSTA_USERNAME")
        self.insta_password = os.getenv("INSTA_PASSWORD")

    def publish_all(self, video_path, title, description, tags):
        # Never report success for an integration that is only a placeholder.
        return {
            "youtube": self.upload_to_youtube_shorts(video_path, title, description),
            "instagram": self.upload_to_instagram(video_path, f"{title}\n\n{description}\n{tags}"),
            "tiktok": self.upload_to_tiktok_manual_fallback(video_path, title),
        }

    def upload_to_youtube_shorts(self, video_path, title, description):
        if not self.youtube_creds:
            print("YouTube Shorts: configure YOUTUBE_CREDS and OAuth before publishing.")
            return False
        # Credentials are not yet exchanged for an authorized API client.
        print("YouTube Shorts: OAuth upload is not implemented; clip remains available locally.")
        return False

    def upload_to_instagram(self, video_path, caption):
        if not (self.insta_username and self.insta_password):
            print("Instagram Reels: configure account credentials before publishing.")
            return False
        print("Instagram Reels: automated publishing is not enabled in this release.")
        return False

    def upload_to_tiktok_manual_fallback(self, video_path, title):
        print(f"TikTok: manual publishing required for {video_path}.")
        return False
