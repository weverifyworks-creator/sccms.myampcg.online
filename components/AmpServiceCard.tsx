import React from 'react';

const AmpServiceCard: React.FC = () => {
    // This URL is from the image provided by the user in the prompt.
    const imageUrl = 'https://lh7-rt.googleusercontent.com/formsz/AN7BsVAPPAeS60dxlLTK7A1C6VhSAEwJCH1UTFldMbdST472wDtpS-mkGnxCJbrchmxN17dC_iZwf9z4DkZ7vAyeViggQUpybARM4ndILvzN_dQRtjkVH4f4tKdWcDHfb_thzVVR9TWnDbICjDWCbK45dh-uSuRLlDPz2GTAWjInrgAhcaKwoFIQgdExVctJZsounwl-eq7a4yQBQAGk=w740?key=kOWwedrZ2Q1mQfdo3NS5dQ';

    return (
        <div className="mt-4 pt-4 border-t border-gray-200">
            <a href="http://www.AMPNotaryNow.website" target="_blank" rel="noopener noreferrer" title="Visit www.AMPNotaryNow.website">
                <img src={imageUrl} alt="AMP Administrative Support and Notary Now" className="w-full h-auto rounded-lg shadow-md hover:opacity-90 transition-opacity" />
            </a>
        </div>
    );
};

export default AmpServiceCard;