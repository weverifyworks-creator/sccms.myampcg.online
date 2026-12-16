import React, { useEffect, useRef } from 'react';

interface PayPalButtonProps {
  hostedButtonId: string;
}

export const PayPalButton: React.FC<PayPalButtonProps> = ({ hostedButtonId }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scriptId = 'paypal-js-sdk';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    const renderButton = () => {
      if ((window as any).paypal && (window as any).paypal.HostedButtons && containerRef.current) {
        containerRef.current.innerHTML = ''; // Clear previous
        (window as any).paypal.HostedButtons({
          hostedButtonId: hostedButtonId
        }).render(containerRef.current);
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = "https://www.paypal.com/sdk/js?client-id=BAA7Qcl8JEIS9sYRSEnpVOuWaaIqmUi86MEb-_cEdWaQWKM8y_szHAn67mVSHrKiqe6x_JYEn6qaOyH1s8&components=hosted-buttons&enable-funding=venmo&currency=USD";
      script.crossOrigin = "anonymous";
      script.async = true;
      script.onload = renderButton;
      document.body.appendChild(script);
    } else {
      // If script is already loaded, just render
      if ((window as any).paypal) {
        renderButton();
      } else {
        script.addEventListener('load', renderButton);
      }
    }
    
    return () => {
      if (script) {
        script.removeEventListener('load', renderButton);
      }
    };
  }, [hostedButtonId]);

  return <div ref={containerRef} id={`paypal-container-${hostedButtonId}`} className="w-full flex justify-center"></div>;
};
