"""Download a YouTube video's audio and transcribe it with OpenAI's speech-to-text API.

Each request works in its own temporary folder, so two users transcribing at the
same time never read each other's audio or transcript. The folder is deleted when
the request finishes, whether it succeeded or not.
"""

import math
import os
import tempfile
from urllib.parse import urlparse

import yt_dlp
from openai import OpenAI
from pydub import AudioSegment

from api.utils.logger import logger
from core.config import config

ALLOWED_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"}

# OpenAI rejects uploads over 25 MB; stay under it with some margin.
MAX_UPLOAD_BYTES = 24 * 1024 * 1024
# Speech only needs a low bitrate: 48 kbit/s mono is about 21 MB per hour.
AUDIO_BITRATE_KBPS = 48


class TranscriptionError(Exception):
    """A video could not be transcribed. The message is safe to show to the user."""


def validate_youtube_url(url: str) -> None:
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or (parsed.hostname or "").lower() not in ALLOWED_HOSTS:
        raise TranscriptionError("Please paste a YouTube video link (youtube.com or youtu.be).")


def _check_duration(url: str) -> None:
    """Read the video's metadata without downloading it and refuse long or live videos."""
    try:
        with yt_dlp.YoutubeDL({"quiet": True, "no_warnings": True, "noplaylist": True}) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise TranscriptionError("Could not open this video. It may be private, removed or region-locked.") from exc

    if info.get("is_live"):
        raise TranscriptionError("Live streams can't be transcribed. Try again after the stream ends.")
    duration = info.get("duration") or 0
    if duration > config.MAX_VIDEO_MINUTES * 60:
        raise TranscriptionError(
            f"This video is {math.ceil(duration / 60)} minutes long. The limit is {config.MAX_VIDEO_MINUTES} minutes."
        )


def _download_audio(url: str, folder: str) -> str:
    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": os.path.join(folder, "audio.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "postprocessors": [{
            "key": "FFmpegExtractAudio",
            "preferredcodec": "mp3",
            "preferredquality": str(AUDIO_BITRATE_KBPS),
        }],
        "postprocessor_args": ["-ac", "1"],  # mono
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
    except yt_dlp.utils.DownloadError as exc:
        raise TranscriptionError("Could not download this video's audio.") from exc

    path = os.path.join(folder, "audio.mp3")
    if not os.path.exists(path):
        raise TranscriptionError("Could not extract audio from this video.")
    return path


def _split_if_needed(path: str, folder: str) -> list[str]:
    """Return the audio as one or more files, each under the upload limit."""
    size = os.path.getsize(path)
    if size <= MAX_UPLOAD_BYTES:
        return [path]

    audio = AudioSegment.from_mp3(path)
    parts = math.ceil(size / MAX_UPLOAD_BYTES)
    chunk_ms = math.ceil(len(audio) / parts)
    chunks = []
    for index in range(parts):
        chunk_path = os.path.join(folder, f"part{index}.mp3")
        audio[index * chunk_ms:(index + 1) * chunk_ms].export(
            chunk_path, format="mp3", bitrate=f"{AUDIO_BITRATE_KBPS}k"
        )
        chunks.append(chunk_path)
    return chunks


def _transcribe_file(client: OpenAI, path: str) -> str:
    with open(path, "rb") as audio_file:
        result = client.audio.transcriptions.create(
            model=config.TRANSCRIBE_MODEL, file=audio_file, response_format="text"
        )
    # response_format="text" returns a plain string.
    return result if isinstance(result, str) else result.text


def transcribe(url: str) -> str:
    """Return the transcript of a YouTube video, or raise TranscriptionError."""
    validate_youtube_url(url)
    _check_duration(url)

    client = OpenAI(api_key=config.OPENAI_API_KEY, timeout=600)
    with tempfile.TemporaryDirectory(prefix="ytnotes-") as folder:
        logger.info("Downloading audio")
        audio_path = _download_audio(url, folder)

        chunks = _split_if_needed(audio_path, folder)
        logger.info(f"Transcribing {len(chunks)} audio part(s) with {config.TRANSCRIBE_MODEL}")
        try:
            text = " ".join(_transcribe_file(client, chunk).strip() for chunk in chunks)
        except Exception as exc:
            logger.error(f"Transcription API call failed: {exc}")
            raise TranscriptionError("The transcription service failed. Please try again.") from exc

    if not text.strip():
        raise TranscriptionError("No speech was found in this video.")
    return text
