// Kept as "xbundle-theme" so existing visitors keep the choice they already saved.
export const THEME_STORAGE_KEY = "xbundle-theme";

// Runs in <head> before the page is painted, so dark-mode users never see a white flash.
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
