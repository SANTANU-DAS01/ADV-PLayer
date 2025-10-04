import React, { useRef, useState, useEffect, useCallback } from "react";
import Hls from "hls.js";
import { Play, Pause, SkipForward, SkipBack, Volume, VolumeX, Settings, Fullscreen, Minimize, Tv } from "lucide-react";

const Player = ({ source = [] }) => {
    const videoRef = useRef(null);
    const timeoutRef = useRef(null);
    const isSeekingRef = useRef(false);
    const wasPlayingBeforeSeekRef = useRef(false);
    const shouldResumePlayRef = useRef(false);

    const [isPlay, setIsPlay] = useState(false);
    const [showAnim, setShowAnim] = useState(false);
    const [showControl, setShowControl] = useState(true);
    const [isCursorHidden, setIsCursorHidden] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [seekTime, setSeekTime] = useState(0);

    const [playList] = useState(["/videos/sample.m3u8", "/videos/sample2.m3u8", "/videos/sample3.m3u8", "/videos/sample4.m3u8", "/videos/sample5.m3u8"]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [isTheatorMode, setIsTheatorMode] = useState(false)

    const [qualityLevels, setQualityLevels] = useState([]);
    const [selectedQuality, setSelectedQuality] = useState(-1);
    const hlsRef = useRef(null);
    const [showLoader, setShowLoader] = useState(false)
    const qualityChangeTimeoutRef = useRef(null);

    const [volume, setVolume] = useState(0.5);
    const [isMuted, setIsMuted] = useState(false);

    // ---------------- FORMAT TIME ----------------
    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
        return `${m}:${s.toString().padStart(2, "0")}`;
    };

    // ---------------- SKIP ----------------
    const handleSkip = (direction) => {
        const totalVideos = playList.length;

        // Show loader immediately when skipping
        setShowLoader(true);

        setCurrentVideoIndex((prevIndex) => {
            let newIndex = prevIndex;
            if (direction === "forward") {
                newIndex = (prevIndex + 1) % totalVideos;
            } else if (direction === "back") {
                newIndex = (prevIndex - 1 + totalVideos) % totalVideos;
            }
            return newIndex;
        });

        setShowControl(true);
        startHideTimer();
    };

    // ---------------- END HANDLER (FIXED FOR STABILITY) ----------------
    const handleVideoEnd = () => {
        const video = videoRef.current;
        if (!video) return;
        const isActuallyEnded = video.duration > 0 && (video.duration - video.currentTime) < 0.5;

        if (isActuallyEnded) {
            handleSkip("forward");
        } else {
            console.warn("False video 'ended' event ignored due to time mismatch. This often occurs after aggressive seeks.");
        }
    };

    // ---------------- PLAY / PAUSE ----------------
    const handlePlay = () => {
        if (!videoRef.current) return;

        const willBePlaying = !isPlay;
        if (willBePlaying) videoRef.current.play();
        else videoRef.current.pause();

        setIsPlay(willBePlaying);

        setShowAnim(true);
        setTimeout(() => setShowAnim(false), 500);

        setShowControl(true);
        setIsCursorHidden(false);

        if (willBePlaying) startHideTimer();
        else if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };

    // ---------------- Quality Change ----------------
    const handleQualityChange = (levelIndex) => {
        const hls = hlsRef.current;
        const video = videoRef.current;
        if (!hls || !video) return;

        const wasPlaying = !video.paused;

        // Set quality immediately
        hls.nextLevel = levelIndex;
        setSelectedQuality(levelIndex);

        // Force audio context refresh to prevent audio loss
        if (wasPlaying) {
            video.pause();
            setTimeout(() => {
                video.play().catch(e => console.warn('Resume play failed:', e));
            }, 50);
        }
    };

    // ---------------- HLS/Source Loader (FIXED DEPENDENCY) ----------------
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const src = playList[currentVideoIndex];
        const shouldAutoPlay = isPlay;
        let hls;

        if (src.endsWith(".m3u8")) {
            if (Hls.isSupported()) {
                hls = new Hls();
                hls.loadSource(src);
                hls.attachMedia(video);

                hlsRef.current = hls;

                hls.on(Hls.Events.MANIFEST_PARSED, () => {
                    setQualityLevels(hls.levels);

                    // Start with highest quality to avoid 240p first segment
                    const highestQualityIndex = hls.levels.length - 1;
                    hls.currentLevel = highestQualityIndex;
                    setSelectedQuality(highestQualityIndex);

                    if (shouldAutoPlay) {
                        video.play()
                            .then(() => setIsPlay(true))
                            .catch(err => {
                                console.error("Autoplay failed:", err);
                                if (err.name !== 'AbortError') {
                                    setIsPlay(false);
                                }
                            });
                    }
                });

            } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
                video.src = src;

                video.addEventListener('loadedmetadata', () => {
                    if (shouldAutoPlay) {
                        video.play()
                            .then(() => setIsPlay(true))
                            .catch(err => {
                                console.error("Autoplay failed:", err);
                                if (err.name !== 'AbortError') {
                                    setIsPlay(false);
                                }
                            });
                    }
                }, { once: true });
            } else {
                console.error("HLS not supported in this browser");
            }
        } else {
            video.src = src;

            video.addEventListener('loadedmetadata', () => {
                if (shouldAutoPlay) {
                    video.play()
                        .then(() => setIsPlay(true))
                        .catch(err => {
                            console.error("Autoplay failed:", err);
                            if (err.name !== 'AbortError') {
                                setIsPlay(false);
                            }
                        });
                }
            }, { once: true });
        }

        return () => {
            if (hls) {
                hls.destroy();
                hlsRef.current = null;
            }
        };
    }, [currentVideoIndex]);

    // ---------------- AUTO HIDE ----------------
    const startHideTimer = () => {
        if (!isPlay) return;
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        timeoutRef.current = setTimeout(() => {
            setShowControl(false);
            setIsCursorHidden(true);
        }, 2000);
    };

    const handleMouseMove = () => {
        if (isSeekingRef.current) {
            setShowControl(true);
            setIsCursorHidden(false);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            return;
        }
        if (isPlay) {
            setShowControl(true);
            setIsCursorHidden(false);
            startHideTimer();
        } else {
            setShowControl(true);
            setIsCursorHidden(false);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }
    };

    const handleMouseLeave = () => {
        if (isSeekingRef.current) return;

        if (isPlay) {
            setShowControl(false);
            setIsCursorHidden(true);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        } else {
            setShowControl(true);
            setIsCursorHidden(false);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }
    };

    // ---------------- SEEK RESUME (Only used after seeking is finished) ----------------
    const handleSeeked = useCallback(() => {
        const video = videoRef.current;
        if (video && shouldResumePlayRef.current) {
            video.play()
                .then(() => setIsPlay(true))
                .catch((error) => {
                    if (error.name !== 'AbortError') {
                        console.error("Error resuming after seek:", error);
                    }
                })
                .finally(() => {
                    shouldResumePlayRef.current = false;
                });
        }
    }, []);

    // ---------------- FULLSCREEN ----------------
    const toggleFullScreen = () => {
        const videoContainer = videoRef.current.parentElement;

        if (!videoContainer) return;

        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            videoContainer.requestFullscreen().catch((err) => {
                console.error(
                    `Error attempting to enable full-screen mode: ${err.message} (${err.name})`
                );
            });
        }

        setShowControl(true);
        startHideTimer();
    };

    useEffect(() => {
        const handleFullScreenChange = () => {
            const isCurrentlyFullScreen = document.fullscreenElement === videoRef.current.parentElement;
            setIsFullScreen(isCurrentlyFullScreen);

            setShowControl(true);
            startHideTimer();
        };

        document.addEventListener("fullscreenchange", handleFullScreenChange);

        return () => {
            document.removeEventListener("fullscreenchange", handleFullScreenChange);
        };
    }, []);

    // ---------------- VIDEO EVENT LISTENERS (Including Loader) ----------------
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleLoadedMetadata = () => {
            setDuration(video.duration);
            setSeekTime(0);
        };
        const handleTimeUpdate = () => {
            if (!isSeekingRef.current) {
                setCurrentTime(video.currentTime);
                setSeekTime(video.currentTime);
            }
        };

        const handleWaiting = () => {
            if (!video.paused) {
                setShowLoader(true);
            }
        }
        const handlePlaying = () => setShowLoader(false);
        const handleCanPlay = () => setShowLoader(false);

        video.addEventListener("seeked", handleSeeked);
        video.addEventListener("loadedmetadata", handleLoadedMetadata);
        video.addEventListener("timeupdate", handleTimeUpdate);
        video.addEventListener("waiting", handleWaiting);
        video.addEventListener("playing", handlePlaying);
        video.addEventListener("canplay", handleCanPlay);
        video.addEventListener("ended", handleVideoEnd);

        return () => {
            video.removeEventListener("seeked", handleSeeked);
            video.removeEventListener("loadedmetadata", handleLoadedMetadata);
            video.removeEventListener("timeupdate", handleTimeUpdate);
            video.removeEventListener("waiting", handleWaiting);
            video.removeEventListener("playing", handlePlaying);
            video.removeEventListener("canplay", handleCanPlay);
            video.removeEventListener("ended", handleVideoEnd);
        };
    }, [handleSeeked, handleVideoEnd]);

    // ---------------- CLEANUP ----------------
    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            if (qualityChangeTimeoutRef.current) clearTimeout(qualityChangeTimeoutRef.current);
        };
    }, []);

    // ---------------- PROGRESS BAR HANDLERS ----------------
    const calculateNewTime = (e, barElement) => {
        const rect = barElement.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        let percentage = clickX / width;
        percentage = Math.max(0, Math.min(1, percentage));
        const newTime = percentage * duration;

        const safeTime = duration - 0.5;
        return Math.min(newTime, safeTime);
    };

    const handleProgressBarClick = (e) => {
        if (isSeekingRef.current || e.target.classList.contains("seek-thumb")) return;

        const video = videoRef.current;
        const hls = hlsRef.current;
        if (!video || !duration) return;

        const progressBar = e.currentTarget;
        const newTime = calculateNewTime(e, progressBar);
        const wasPlaying = !video.paused;

        setShowLoader(true);

        if (wasPlaying) {
            video.pause();
        }

        if (hls) {
            const targetLevel = selectedQuality === -1 ? hls.currentLevel : selectedQuality;

            hls.stopLoad();

            if (targetLevel !== -1) {
                hls.currentLevel = targetLevel;
            }

            hls.startLoad(newTime);

            // Wait for HLS to load fragments before seeking
            const handleFragLoaded = () => {
                video.currentTime = newTime;
                setSeekTime(newTime);
                setCurrentTime(newTime);

                if (wasPlaying) {
                    const resumeAfterSeek = () => {
                        video.removeEventListener('canplaythrough', resumeAfterSeek);
                        setShowLoader(false);
                        video.play()
                            .then(() => setIsPlay(true))
                            .catch(err => console.error("Error resuming play after click seek:", err));
                    };
                    video.addEventListener('canplaythrough', resumeAfterSeek, { once: true });

                    // Fallback timeout in case canplaythrough doesn't fire
                    setTimeout(() => {
                        if (video.paused && wasPlaying) {
                            setShowLoader(false);
                            video.play()
                                .then(() => setIsPlay(true))
                                .catch(err => console.error("Fallback play error:", err));
                        }
                    }, 2000);
                } else {
                    setShowLoader(false);
                }
            };

            // Small delay to let HLS start loading
            setTimeout(handleFragLoaded, 100);
        } else {
            video.currentTime = newTime;
            setSeekTime(newTime);
            setCurrentTime(newTime);

            if (wasPlaying) {
                const resumeAfterSeek = () => {
                    video.removeEventListener('canplaythrough', resumeAfterSeek);
                    setShowLoader(false);
                    video.play()
                        .then(() => setIsPlay(true))
                        .catch(err => console.error("Error resuming play after click seek:", err));
                };
                video.addEventListener('canplaythrough', resumeAfterSeek, { once: true });
            } else {
                setShowLoader(false);
            }
        }

        startHideTimer();
    };

    const handleProgressMouseDown = (e) => {
        e.preventDefault();

        const video = videoRef.current;
        if (!video) return;

        const bar = e.currentTarget.closest('.progress-bar-container');
        if (!bar) return;

        setShowLoader(true);

        wasPlayingBeforeSeekRef.current = !video.paused;
        isSeekingRef.current = true;

        const initialTime = calculateNewTime(e, bar);
        setSeekTime(initialTime);

        const moveHandler = (moveEvent) => {
            const newTime = calculateNewTime(moveEvent, bar);
            setSeekTime(newTime);

            video.currentTime = newTime;
            setCurrentTime(newTime);
        };

        const upHandler = () => {
            const finalTime = Math.min(seekTime, duration - 0.5);
            const hls = hlsRef.current;

            if (hls) {
                const targetLevel = selectedQuality === -1 ? hls.currentLevel : selectedQuality;

                hls.stopLoad();

                if (targetLevel !== -1) {
                    hls.currentLevel = targetLevel;
                }

                video.currentTime = finalTime;
                setCurrentTime(finalTime);

                hls.startLoad(finalTime);
            } else {
                video.currentTime = finalTime;
                setCurrentTime(finalTime);
            }

            isSeekingRef.current = false;

            if (wasPlayingBeforeSeekRef.current) {
                shouldResumePlayRef.current = true;
                video.play().catch(err => {
                    if (err.name !== 'AbortError') {
                        console.error("Error resuming play after drag seek:", err);
                    }
                });
            } else {
                setShowLoader(false);
            }

            window.removeEventListener("mousemove", moveHandler);
            window.removeEventListener("mouseup", upHandler);
            startHideTimer();
        };

        window.addEventListener("mousemove", moveHandler);
        window.addEventListener("mouseup", upHandler);
    };

    // ---------------- VOLUME CONTROL ----------------
    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.volume = isMuted ? 0 : volume;
        }
    }, [volume, isMuted]);

    const handleVolumeChange = (e) => {
        const newVolume = e.target.value / 100;

        if (videoRef.current) {
            videoRef.current.volume = newVolume;
        }

        setVolume(newVolume);
        setIsMuted(newVolume === 0);
    };

    const toggleMute = () => {
        if (isMuted) {
            setIsMuted(false);
            if (volume === 0) setVolume(0.5);
        } else {
            setIsMuted(true);
        }
    };

    const displayTime = isSeekingRef.current ? seekTime : currentTime;
    const progressPercent = duration ? (displayTime / duration) * 100 : 0;
    const cursorClass = isCursorHidden ? "cursor-none" : "cursor-default";

    const volumePercent = isMuted ? 0 : volume * 100;
    const inputValue = isMuted ? 0 : volume * 100;

    return (
        <div
            className={`${!isTheatorMode ? "w-[796px] h-[448px]" : "w-full h-[600px]"} transition-all duration-300 bg-black rounded-md relative overflow-hidden ${cursorClass}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <video
                ref={videoRef}
                onClick={handlePlay}
                className="w-full h-full"
            />

            {showLoader ? (
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
                showAnim && (
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/60 rounded-full p-6 animate-pulsePlay">
                        {isPlay ? (
                            <Pause fill="#fff" className="w-10 h-10" />
                        ) : (
                            <Play fill="#fff" className="w-10 h-10" />
                        )}
                    </div>
                )
            )}

            {showControl && (
                <div className="absolute bottom-0 w-full text-white px-2 py-2 transition-opacity duration-300 bg-gradient-to-t from-black/70 to-transparent">
                    <div
                        className="progress-bar-container w-full h-4 relative flex items-center cursor-pointer"
                        onClick={handleProgressBarClick}
                    >
                        <div className="absolute w-full h-1 bg-white/40 rounded-sm overflow-hidden">
                            <div className="h-full bg-red-500" style={{ width: `${progressPercent}%` }} />
                        </div>
                        <div
                            className="seek-thumb absolute w-3 h-3 bg-red-500 rounded-full -translate-x-1/2 transform transition-transform duration-75 ease-out-quad"
                            style={{ left: `${progressPercent}%` }}
                            onMouseDown={handleProgressMouseDown}
                        />
                    </div>

                    <div className="flex items-center justify-between mt-1 px-1">
                        <div className="flex items-center gap-3">
                            <SkipBack
                                className="w-5 h-5 cursor-pointer"
                                fill="#fff"
                                onClick={() => handleSkip("back")}
                            />
                            <div onClick={handlePlay} className="cursor-pointer">
                                {isPlay ? (
                                    <Pause className="w-5 h-5" fill="#fff" />
                                ) : (
                                    <Play className="w-5 h-5" fill="#fff" />
                                )}
                            </div>
                            <SkipForward
                                className="w-5 h-5 cursor-pointer"
                                fill="#fff"
                                onClick={() => handleSkip("forward")}
                            />

                            <div className="flex items-center group">
                                <div onClick={toggleMute} className="cursor-pointer">
                                    {isMuted || volume === 0 ? (
                                        <VolumeX fill="white" />
                                    ) : (
                                        <Volume fill="white" />
                                    )}
                                </div>

                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={inputValue}
                                    onChange={handleVolumeChange}
                                    style={{ "--value": `${volumePercent}%` }}
                                    className="
                                        w-0 opacity-0
                                        group-hover:w-20 group-hover:opacity-100
                                        focus:w-20 focus:opacity-100
                                        transition-all duration-300 ease-in-out
                                        h-2 rounded-lg"
                                />
                            </div>

                            <div className="text-sm">
                                {formatTime(displayTime)} / {formatTime(duration)}
                            </div>
                        </div>

                        <div className="right flex gap-3 items-center">
                            <Settings className="w-5 h-5 cursor-pointer" />

                            <div className="quality-selector">
                                <select
                                    value={selectedQuality}
                                    onChange={(e) => handleQualityChange(Number(e.target.value))}
                                    style={{ background: 'black', color: 'white', border: '1px solid gray', padding: '2px', borderRadius: '4px' }}
                                >
                                    <option value={-1}>Auto</option>
                                    {qualityLevels.map((level, index) => (
                                        <option key={index} value={index}>
                                            {level.height}p
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <Tv onClick={() => setIsTheatorMode(!isTheatorMode)} className="w-5 h-5 cursor-pointer" />
                            <div onClick={toggleFullScreen} className="cursor-pointer">
                                {isFullScreen ? (
                                    <Minimize className="w-5 h-5" />
                                ) : (
                                    <Fullscreen className="w-5 h-5" />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Player;