'use client';
import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// Studio places the selected defaults and the standalone engine in this module.
const GlassRecorder = forwardRef(function GlassRecorder({ className, style, frame, ...props }, ref) {
  const host = useRef(null);
  const instance = useRef(null);
  // A parent render must not restart the timeline. All settings are scalars.
  const settings = recorderOptions({ ...configured, ...props });
  if (frame != null) settings.autoPlay = false;
  const key = JSON.stringify(settings);
  const initial = useRef(key);
  useEffect(() => {
    const player = createRecorder(host.current, JSON.parse(initial.current));
    instance.current = player;
    return () => {
      player.dispose();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    instance.current.update(JSON.parse(key));
  }, [key]);
  useEffect(() => {
    if (frame != null) instance.current.seek(frame);
  }, [frame, key]);
  useImperativeHandle(
    ref,
    () => ({
      play: (at) => instance.current?.play(at),
      pause: () => instance.current?.pause(),
      seek: (at) => instance.current?.seek(at),
      toggle: () => instance.current?.toggle(),
    }),
    [],
  );
  return createElement('div', {
    ref: host,
    className,
    style: { width: '100%', borderRadius: 24, aspectRatio: '3 / 2', ...style },
  });
});
export default GlassRecorder;
