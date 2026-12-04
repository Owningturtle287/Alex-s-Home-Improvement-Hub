export function setupWebShell(dark: boolean) {
  document.title = 'Home Improvement Hub';
  document.documentElement.lang = 'en';
  const root = document.documentElement;
  root.style.colorScheme = dark ? 'dark' : 'light';
  const background = dark ? '#101E2C' : '#F1F7FC';
  root.style.backgroundColor = background;
  document.body.style.backgroundColor = background;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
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
      :focus-visible { outline: 2px solid #397CAD; outline-offset: 3px; }
    `;
    document.head.append(css);
  }
}
