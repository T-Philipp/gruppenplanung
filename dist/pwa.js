// Installability uses only a manifest. No service worker or persistent user data.
const installButton=document.getElementById('installApp');
let installPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;installButton.hidden=false;});
installButton.addEventListener('click',async()=>{if(!installPrompt)return;const prompt=installPrompt;installPrompt=null;installButton.hidden=true;try{await prompt.prompt();await prompt.userChoice;}catch{ /* The browser menu remains available for installation. */ }});
window.addEventListener('appinstalled',()=>{installPrompt=null;installButton.hidden=true;});
