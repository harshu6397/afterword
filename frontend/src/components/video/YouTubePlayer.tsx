import React, { useState } from 'react';
import { PlayIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { extractYouTubeVideoId } from '../../utils/helpers';

interface YouTubePlayerProps {
  url: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  showTitle?: boolean;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  url,
  title = 'YouTube Video',
  className = 'w-full',
  autoplay = false,
  showTitle = true,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const videoId = extractYouTubeVideoId(url);

  if (!videoId) {
    return (
      <div className={`bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 p-8 text-center ${className}`}>
        <div className="text-gray-500">
          <PlayIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-sm">Invalid YouTube URL</p>
        </div>
      </div>
    );
  }

  const embedUrl = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

  const handlePlay = () => {
    setIsLoaded(true);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

    return (
      <>
        <div className={`relative bg-black rounded-lg overflow-hidden shadow-lg ${className}`}>
          {showTitle && (
            <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 to-transparent p-4 z-10">
              <h3 className="text-white font-medium text-sm truncate">{title}</h3>
            </div>
          )}

          {!isLoaded ? (
            <div 
              className="relative cursor-pointer group w-full"
              onClick={handlePlay}
            >
              <img
                src={thumbnailUrl}
                alt={title}
                className="w-full aspect-video object-cover"
                loading="lazy"
              />            {/* Play Button Overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
              <div className="bg-red-600 hover:bg-red-700 rounded-full p-4 transition-all transform group-hover:scale-110 shadow-lg">
                <PlayIcon className="h-8 w-8 text-white ml-1" />
              </div>
            </div>

            {/* Duration badge (if we had duration data) */}
            <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
              YouTube
            </div>
          </div>
          ) : (
            <div className="relative w-full">
              <iframe
                src={embedUrl}
                title={title}
                className="w-full aspect-video"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                loading="lazy"
              />            
            <button
              onClick={toggleFullscreen}
              className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white p-2 rounded-lg transition-colors z-10"
              title="Toggle fullscreen"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
          </div>
        )}

        {/* External link */}
        <div className="absolute bottom-2 left-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-black/50 hover:bg-black/70 text-white text-xs px-3 py-1 rounded-full transition-colors"
            title="Open in YouTube"
          >
            Watch on YouTube
          </a>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-7xl">
            <button
              onClick={toggleFullscreen}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
              title="Close fullscreen"
            >
              <XMarkIcon className="h-8 w-8" />
            </button>
            
            <div className="relative w-full">
              <iframe
                src={embedUrl}
                title={title}
                className="w-full aspect-video rounded-lg"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Compact version for smaller spaces
export const YouTubePlayerCompact: React.FC<YouTubePlayerProps> = ({
  url,
  title = 'YouTube Video',
  className = '',
}) => {
  const videoId = extractYouTubeVideoId(url);

  if (!videoId) {
    return null;
  }

  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`block relative group rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow ${className}`}
    >
      <img
        src={thumbnailUrl}
        alt={title}
        className="w-full aspect-video object-cover"
        loading="lazy"
      />
      
      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
        <div className="bg-red-600 rounded-full p-2 shadow-lg">
          <PlayIcon className="h-4 w-4 text-white ml-0.5" />
        </div>
      </div>
      
      <div className="absolute bottom-1 right-1 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded">
        YouTube
      </div>
    </a>
  );
};
