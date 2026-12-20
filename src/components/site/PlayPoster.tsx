import Image from 'next/image'

// The still and play button shared by every click-to-play video: the poster
// at full strength with a plain round button in the middle, and nothing
// heavier than the poster loads until someone shows intent. `onWarm` fires
// on hover, focus, or the start of a tap, just before the click. The button
// sits on a photo, so it keeps its white and near-black in both modes. A
// video at the top of a page (`priority`) is the first thing seen, so its
// poster loads straight away instead of waiting to be scrolled near.
export function PlayPoster({
  poster,
  title,
  onPlay,
  onWarm,
  priority = false,
}: {
  poster: string
  title: string
  onPlay: () => void
  onWarm?: () => void
  priority?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      onPointerEnter={onWarm}
      onPointerDown={onWarm}
      onFocus={onWarm}
      aria-label={`Play ${title}`}
      className="group absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-none"
    >
      <Image
        src={poster}
        alt=""
        fill
        quality={90}
        sizes="(min-width: 1008px) 960px, calc(100vw - 48px)"
        preload={priority}
        fetchPriority={priority ? 'high' : undefined}
        unoptimized={poster.endsWith('.svg')}
        className="object-cover"
      />
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 outline-2 outline-offset-[3px] outline-white transition-colors duration-150 group-hover:bg-white group-focus-visible:outline sm:h-[72px] sm:w-[72px]"
      >
        {/* The triangle sits a little right of centre, where the eye reads
            it as centred. */}
        <svg viewBox="0 0 21 26" className="ml-[5px] h-[22px] w-[17px] fill-[#1C1C1C] sm:ml-[7px] sm:h-[26px] sm:w-[21px]">
          <path d="M0 0L21 13L0 26Z" />
        </svg>
      </span>
    </button>
  )
}
