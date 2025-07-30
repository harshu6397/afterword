import yt_dlp
import whisper
import os
from pydub import AudioSegment

def download_video(url, output_path='video'):
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': f'{output_path}.%(ext)s',
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([url])
    return f'{output_path}.mp3'

def convert_to_wav(mp3_path, wav_path):
    audio = AudioSegment.from_mp3(mp3_path)
    audio.export(wav_path, format='wav')

def transcribe_audio(wav_path):
    model = whisper.load_model("tiny")
    result = model.transcribe(wav_path, verbose=True)
    return result["text"]

def save_transcription(text, output_path='transcription.md'):
    with open(output_path, 'w') as file:
        file.write(text)

def transcribe(url):
    try:
        print("Downloading video...")
        mp3_path = download_video(url)
        
        print("Converting MP3 to WAV...")
        wav_path = 'video.wav'
        convert_to_wav(mp3_path, wav_path)
        
        print("Transcribing audio...")
        transcription = transcribe_audio(wav_path)

        print("Saving transcription...")
        save_transcription(transcription)
        
        print(f"Transcription complete.")
        
        # Clean up
        os.remove(mp3_path)
        os.remove(wav_path)
        
        return transcription
    except Exception as e:
        print(f"An error occurred: {e}")