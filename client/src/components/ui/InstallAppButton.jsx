import { useState, useEffect } from 'react';

const InstallAppButton = () => {
 const [installPrompt, setInstallPrompt] = useState(null);

 useEffect(() => {
 window.addEventListener('beforeinstallprompt', (e) => {
 e.preventDefault();
 setInstallPrompt(e);
 });
 }, []);

 const handleInstallClick = () => {
 if (installPrompt) {
 installPrompt.prompt();
 installPrompt.userChoice.then((choiceResult) => {
 if (choiceResult.outcome === 'accepted') {
 setInstallPrompt(null);
 }
 });
 }
 };

 return (
 <div>
 {installPrompt && (
 <button onClick={handleInstallClick}>
 Cihaza Yükle
 </button>
 )}
 </div>
 );
};

export default InstallAppButton;