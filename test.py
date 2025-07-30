import yt_dlp
import whisper
import os
from pydub import AudioSegment

def download_video(url, output_path='video'):
    ydl_opts = {
        'format': 'bestvideo[height<=720]+bestaudio/best[ext=mp4]',
        'outtmpl': f'{output_path}.%(ext)s',
        'postprocessors': [
            {
                'key': 'FFmpegVideoConvertor',
                'preferedformat': 'mov',  # Convert to .mov format
            }
        ],
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([url])
    return f'{output_path}.mov'

def convert_to_wav(mp4_path, wav_path):
    audio = AudioSegment.from_file(mp4_path, format='mov')
    audio.export(wav_path, format='wav')

def transcribe_audio(wav_path):
    model = whisper.load_model("small")
    result = model.transcribe(wav_path)
    return result["text"]

def save_transcription(text, output_path='transcription.md'):
    with open(output_path, 'w') as file:
        file.write(text)

def transcribe(url):
    try:
        print("Downloading video...")
        mov_path = download_video(url)
        
        # print("Converting MOV to WAV...")
        # wav_path = 'video.wav'
        # convert_to_wav(mov_path, wav_path)
        
        # print("Transcribing audio...")
        # transcription = transcribe_audio(wav_path)

        # print("Saving transcription...")
        # save_transcription(transcription)
        
        # print(f"Transcription complete.")
        
        # # Clean up
        # os.remove(mov_path)
        # os.remove(wav_path)
        
        # return transcription
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == '__main__':
    transcribe('https://youtu.be/hFoAgH0v510')