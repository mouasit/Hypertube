import { getStreamUrl, getSubtitlesUrl } from '@/api/movies';
import { useParams } from 'react-router-dom';

export default function Watch() {
  const { movieId = '' } = useParams();
  const streamUrl: string = getStreamUrl({ movieId });
  const subtitlesUrl: string = getSubtitlesUrl({ movieId });

  return (
    <div className="flex flex-1 items-center justify-center bg-black">
      {/* crossOrigin: the server is on another origin (3000), and <track> subtitles need CORS to load */}
      <video
        key={movieId}
        src={streamUrl}
        controls
        autoPlay
        muted
        crossOrigin="anonymous"
        className="max-h-[90vh] w-[90vw]"
      >
        <track src={subtitlesUrl} kind="subtitles" srcLang="en" label="English" default />
      </video>
    </div>
  );
}
