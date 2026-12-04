export function setupWebShell(dark: boolean) {
  document.title = 'Home Improvement Hub';
  document.documentElement.lang = 'en';
  const root = document.documentElement;
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.style.backgroundColor = dark ? '#141D17' : '#F7F6F1';
  let css = document.getElementById('hub-touch-styles');
  if (!css) {
    css = document.createElement('style');
    css.id = 'hub-touch-styles';
    css.textContent = `
      html, body, #root { overscroll-behavior: none; }
      body, body * { touch-action: manipulation; -webkit-user-select: none; user-select: none; }
      body input, body textarea, body [contenteditable="true"] {
        -webkit-user-select: text; user-select: text;
      }
      :focus-visible { outline: 2px solid #719674; outline-offset: 3px; }
    `;
    document.head.append(css);
  }
}
