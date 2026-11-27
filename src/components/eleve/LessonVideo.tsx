"use client";

/**
 * Player for a video file hosted by the academy. It hides the ways a browser offers to save
 * the file (download button, right-click menu, picture-in-picture, casting). This discourages
 * copying; it cannot make it impossible, which is why the page also prints the student's email
 * over the picture.
 */
export function LessonVideo({ src }: { src: string }) {
  return (
    <video
      controls
      playsInline
      controlsList="nodownload noremoteplayback"
      disablePictureInPicture
      disableRemotePlayback
      onContextMenu={(event) => event.preventDefault()}
      className="h-full w-full"
      src={src}
    />
  );
}
