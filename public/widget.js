(function() {
  // WeVerify Live Support Embed Script
  const APP_URL = 'https://ais-dev-6kgccsgygwr3yd7w3flhl6-412339170317.us-east1.run.app';
  
  let popupWindow = null;

  function openPopup() {
    const width = 420;
    const height = 650;
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);
    
    if (popupWindow && !popupWindow.closed) {
      popupWindow.focus();
    } else {
      popupWindow = window.open(
        `${APP_URL}/#/live-chat-widget?embedded=true`,
        'WeVerifyLiveChat',
        `width=${width},height=${height},left=${left},top=${top},resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no`
      );
      
      if (popupWindow) {
        popupWindow.focus();
      } else {
        alert('Please allow popups for this website to open the live chat.');
      }
    }
  }

  class WeVerifyLiveChat extends HTMLElement {
    connectedCallback() {
      // Create button
      const buttonContainer = document.createElement('div');
      buttonContainer.className = 'weverify-chat-button weverify-inline-btn';
      buttonContainer.style.display = 'inline-flex';
      buttonContainer.style.alignItems = 'center';
      buttonContainer.style.cursor = 'pointer';
      buttonContainer.style.fontFamily = 'system-ui, -apple-system, sans-serif';
      buttonContainer.style.backgroundColor = 'transparent';
      buttonContainer.style.padding = '0';
      buttonContainer.style.borderRadius = '9999px';
      buttonContainer.style.transition = 'transform 0.2s';
      buttonContainer.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
      buttonContainer.style.overflow = 'hidden';
      
      buttonContainer.innerHTML = '<img src="http://www.ampcgfoundation.org/img/livechatonlinelogo.png" alt="Live Chat Online" style="width: 160px; height: auto; object-fit: contain; filter: drop-shadow(0 20px 13px rgba(0, 0, 0, 0.03)) drop-shadow(0 8px 5px rgba(0, 0, 0, 0.08));" />';

      // Hover effect
      buttonContainer.addEventListener('mouseenter', () => {
        buttonContainer.style.transform = 'scale(1.05)';
      });
      buttonContainer.addEventListener('mouseleave', () => {
        buttonContainer.style.transform = 'scale(1)';
      });
      buttonContainer.addEventListener('mousedown', () => {
        buttonContainer.style.transform = 'scale(0.95)';
      });
      buttonContainer.addEventListener('mouseup', () => {
        buttonContainer.style.transform = 'scale(1.05)';
      });

      // Click handler
      buttonContainer.addEventListener('click', () => {
        openPopup();
      });

      this.appendChild(buttonContainer);
    }
  }

  // Define the custom element
  if (!customElements.get('weverify-live-chat')) {
    customElements.define('weverify-live-chat', WeVerifyLiveChat);
  }

  // Fallback: if they just included the script but no custom element,
  // we can inject a floating button automatically after DOM loads.
  function injectFloatingButton() {
    if (document.querySelector('weverify-live-chat')) return; // They used the custom element

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'weverify-chat-button';
    buttonContainer.style.position = 'fixed';
    buttonContainer.style.bottom = '24px';
    buttonContainer.style.right = '24px';
    buttonContainer.style.zIndex = '999998';
    buttonContainer.style.display = 'flex';
    buttonContainer.style.flexDirection = 'column';
    buttonContainer.style.alignItems = 'flex-end';
    buttonContainer.style.cursor = 'pointer';
    buttonContainer.style.fontFamily = 'system-ui, -apple-system, sans-serif';

    buttonContainer.style.transition = 'transform 0.2s';

    const button = document.createElement('div');
    button.style.width = '160px';
    button.style.height = 'auto';
    button.style.backgroundColor = 'transparent';
    button.style.borderRadius = '9999px';
    button.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
    button.style.display = 'flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.style.overflow = 'hidden';
    
    button.innerHTML = '<img src="http://www.ampcgfoundation.org/img/livechatonlinelogo.png" alt="Live Chat Online" style="width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 20px 13px rgba(0, 0, 0, 0.03)) drop-shadow(0 8px 5px rgba(0, 0, 0, 0.08));" />';

    buttonContainer.appendChild(button);
    document.body.appendChild(buttonContainer);

    buttonContainer.addEventListener('mouseenter', () => {
      buttonContainer.style.transform = 'scale(1.05)';
    });
    buttonContainer.addEventListener('mouseleave', () => {
      buttonContainer.style.transform = 'scale(1)';
    });
    buttonContainer.addEventListener('mousedown', () => {
      buttonContainer.style.transform = 'scale(0.95)';
    });
    buttonContainer.addEventListener('mouseup', () => {
      buttonContainer.style.transform = 'scale(1.05)';
    });

    buttonContainer.addEventListener('click', () => {
      openPopup();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFloatingButton);
  } else {
    // Use setTimeout to allow any synchronous custom elements to be parsed first
    setTimeout(injectFloatingButton, 0);
  }
})();
