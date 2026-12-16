import React, { useRef, useState, useEffect } from 'react';

export interface Point {
    x: number;
    y: number;
}

interface SignaturePadProps {
    onClear?: () => void;
    onEnd?: (dataUrl: string, paths: Point[][]) => void;
}

const SignaturePad = React.forwardRef<{ clear: () => void, isEmpty: () => boolean, toDataURL: () => string | null, getPaths: () => Point[][] }, SignaturePadProps>(({ onClear, onEnd }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [empty, setEmpty] = useState(true);
    
    // Store signature paths
    const pathsRef = useRef<Point[][]>([]);
    const currentPathRef = useRef<Point[]>([]);
    const hasDrawnRef = useRef<boolean>(false);

    React.useImperativeHandle(ref, () => ({
        clear: () => {
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                }
            }
            setEmpty(true);
            hasDrawnRef.current = false;
            pathsRef.current = [];
            currentPathRef.current = [];
            if (onClear) onClear();
        },
        isEmpty: () => !hasDrawnRef.current && empty,
        toDataURL: () => {
            if ((!hasDrawnRef.current && empty) || !canvasRef.current) return null;
            return canvasRef.current.toDataURL('image/png');
        },
        getPaths: () => {
            return pathsRef.current;
        }
    }));

    useEffect(() => {
        const canvas = canvasRef.current;
        if (canvas) {
            // Setup canvas context
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.strokeStyle = 'black';
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
            }
            
            // Adjust resolution
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
        }
    }, []);

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        setIsDrawing(true);
        setEmpty(false);
        hasDrawnRef.current = true;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        
        let clientX, clientY;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        const rect = canvas.getBoundingClientRect();
        
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        
        const normX = x / rect.width;
        const normY = y / rect.height;
        currentPathRef.current = [{ x: normX, y: normY }];

        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        
        let clientX, clientY;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        const rect = canvas.getBoundingClientRect();
        
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        
        const normX = x / rect.width;
        const normY = y / rect.height;
        currentPathRef.current.push({ x: normX, y: normY });
        
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const stopDrawing = () => {
        if (!isDrawing) return;
        if (currentPathRef.current.length > 0) {
            pathsRef.current.push([...currentPathRef.current]);
            currentPathRef.current = [];
        }
        setIsDrawing(false);
        if (onEnd && canvasRef.current && hasDrawnRef.current) {
            onEnd(canvasRef.current.toDataURL('image/png'), pathsRef.current);
        }
    };

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full cursor-crosshair touch-none"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
        />
    );
});

SignaturePad.displayName = 'SignaturePad';
export default SignaturePad;
