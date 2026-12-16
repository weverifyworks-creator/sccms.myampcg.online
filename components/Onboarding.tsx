import React, { useState, useEffect, useRef } from 'react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

interface OnboardingProps {
    onComplete: () => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
    const [videoEnded, setVideoEnded] = useState(false);
    const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isSigned, setIsSigned] = useState(false);

    const createPlayer = () => {
        if (document.getElementById('youtube-player')) {
            new window.YT.Player('youtube-player', {
                height: '100%',
                width: '100%',
                videoId: 'RcniehJobSo',
                playerVars: {
                    'playsinline': 1,
                    'autoplay': 1,
                    'controls': 0,
                    'rel': 0,
                    'modestbranding': 1
                },
                events: {
                    'onReady': (event: any) => {
                        event.target.playVideo();
                    },
                    'onStateChange': (event: any) => {
                        if (event.data === window.YT.PlayerState.ENDED) {
                            setVideoEnded(true);
                        }
                    }
                }
            });
        }
    };

    useEffect(() => {
        if (window.YT && window.YT.Player) {
            createPlayer();
        } else {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
            window.onYouTubeIframeAPIReady = createPlayer;
        }

        return () => {
            window.onYouTubeIframeAPIReady = () => {}; // Cleanup
        }
    }, []);
    
    useEffect(() => {
        const canvas = signatureCanvasRef.current;
        if (!canvas) return;
        
        const parent = canvas.parentElement;
        if (!parent) return;

        const resizeCanvas = () => {
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight;
        };
        
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        let drawing = false;

        const getEventPosition = (e: MouseEvent | TouchEvent) => {
             const rect = canvas.getBoundingClientRect();
             if (e instanceof MouseEvent) {
                return { x: e.clientX - rect.left, y: e.clientY - rect.top };
            } else {
                return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
            }
        }

        const startDrawing = (e: MouseEvent | TouchEvent) => {
            if (!videoEnded) return;
            drawing = true;
            const { x, y } = getEventPosition(e);
            ctx.beginPath();
            ctx.moveTo(x, y);
        };

        const stopDrawing = () => {
            if (!videoEnded) return;
            drawing = false;
            ctx.beginPath();
        };

        const draw = (e: MouseEvent | TouchEvent) => {
            if (!drawing || !videoEnded) return;
            e.preventDefault();
            setIsSigned(true);

            const { x, y } = getEventPosition(e);
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#000000';
            
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
        };
        
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('touchstart', startDrawing, { passive: false });
        canvas.addEventListener('touchend', stopDrawing);
        canvas.addEventListener('touchmove', draw, { passive: false });

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            canvas.removeEventListener('mousedown', startDrawing);
            canvas.removeEventListener('mouseup', stopDrawing);
            canvas.removeEventListener('mousemove', draw);
            canvas.removeEventListener('touchstart', startDrawing);
            canvas.removeEventListener('touchend', stopDrawing);
            canvas.removeEventListener('touchmove', draw);
        };
    }, [videoEnded]);

    const handleClearSignature = () => {
        if (signatureCanvasRef.current) {
            const canvas = signatureCanvasRef.current;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                setIsSigned(false);
            }
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-90 z-[2000] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-6xl">
                <h1 className="text-3xl font-bold text-gray-800 mb-2 text-center">Welcome to AMPCG!</h1>
                <p className="text-gray-600 mb-6 text-center">Please watch the full introductory video and sign the acknowledgement to continue.</p>
                
                <div className="flex flex-col md:flex-row gap-8">
                    {/* Video Column */}
                    <div className="md:w-1/2">
                        <div className="video-responsive bg-black rounded-lg overflow-hidden shadow-lg">
                            <div id="youtube-player"></div>
                        </div>
                    </div>

                    {/* Signature Column */}
                    <div className="md:w-1/2 flex flex-col">
                        <p className="text-gray-700 text-left mb-2 text-sm">
                           I agree and accept the terms of employment, policies and TOS that may be found at <a href="http://www.ampcgllp.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">www.ampcgllp.com</a>
                        </p>
                         <div className={`relative w-full flex-1 border border-gray-400 rounded-lg bg-gray-50 touch-none transition-opacity ${!videoEnded ? 'opacity-50 cursor-not-allowed' : ''}`}>
                            <canvas ref={signatureCanvasRef} className="w-full h-full"></canvas>
                             {!videoEnded && (
                                <div className="absolute inset-0 flex items-center justify-center bg-gray-200 bg-opacity-75 rounded-lg">
                                    <p className="text-gray-600 font-semibold">Please finish the video to sign.</p>
                                </div>
                            )}
                            {videoEnded && !isSigned && (
                                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-gray-300 italic pointer-events-none">Sign here</span>
                            )}
                        </div>
                        <div className="flex justify-between items-center mt-4">
                            <button 
                                onClick={handleClearSignature} 
                                className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 disabled:opacity-50"
                                disabled={!videoEnded}
                            >
                                Clear
                            </button>
                            <button 
                                onClick={onComplete} 
                                disabled={!videoEnded || !isSigned}
                                className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed"
                            >
                                Acknowledge and Continue
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
