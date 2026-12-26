(() => {
  "use strict";
  const existing = document.querySelector("footer");
  const footer = existing || document.createElement("footer");
  footer.className = "first-three-footer";
  footer.innerHTML = `
    <div class="ft-footer-inner">
      <a class="ft-footer-brand" href="/first-three/" aria-label="FIRST THREE home">FIRST THREE</a>
      <p class="ft-footer-tagline">THE DAILY EDITION · INDEPENDENT NEWS COMMENTARY</p>
      <nav class="ft-footer-links" aria-label="Legal and site links">
        <a href="/first-three/terms/">Terms of Use</a>
        <a href="/first-three/privacy/">Privacy Policy</a>
        <a href="/first-three/accessibility/">Accessibility</a>
        <a href="/first-three/editorial-standards/">Editorial Standards</a>
        <a href="/first-three/copyright/">Copyright &amp; Takedown</a>
        <a href="/first-three/disclaimer/">Disclaimer</a>
        <a href="/first-three/sources.html">Source Directory</a>
        <a href="/first-three/">Home</a>
      </nav>
      <p class="ft-footer-disclaimer">FIRST THREE is an independent project and is not affiliated with, endorsed by, or sponsored by ABC, ABC News, or The Walt Disney Company. All trademarks and service marks belong to their respective owners.</p>
      <p class="ft-footer-copy">© <span class="ft-current-year"></span> FIRST THREE. All rights reserved.</p>
    </div>`;
  if (!existing) document.body.appendChild(footer);
  footer.querySelector(".ft-current-year").textContent = new Date().getFullYear();
  const main = document.querySelector("main");
  if (main && !document.querySelector(".ft-skip-link")) {
    if (!main.id) main.id = "main-content";
    const skip = document.createElement("a");
    skip.className = "ft-skip-link";
    skip.href = "#" + main.id;
    skip.textContent = "Skip to main content";
    document.body.insertBefore(skip, document.body.firstChild);
  }

  if (!document.getElementById("first-three-footer-style")) {
    const style = document.createElement("style");
    style.id = "first-three-footer-style";
    style.textContent = `
      .ft-skip-link{position:fixed;z-index:100000;top:10px;left:10px;padding:12px 16px;background:#e2c58e;color:#101114!important;border-radius:6px;font-weight:800;transform:translateY(-160%);transition:transform .15s ease}.ft-skip-link:focus{transform:translateY(0);outline:3px solid #fff;outline-offset:3px}
      :where(a,button,input,select,textarea,[tabindex]):focus-visible{outline:3px solid #e2c58e!important;outline-offset:3px!important}
      @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
      .first-three-footer{display:block!important;width:100%;margin:70px 0 0;padding:34px 22px 28px;background:#15171c!important;border-top:1px solid rgba(199,166,107,.35);color:#aaa!important;text-align:center!important;font:12px/1.7 "DM Sans",Arial,sans-serif!important;letter-spacing:0!important}
      .ft-footer-inner{width:min(100%,1050px);margin:0 auto}
      .ft-footer-brand{display:inline-block;color:#e2c58e!important;text-decoration:none;font-size:16px;font-weight:800;letter-spacing:3px}
      .ft-footer-tagline{margin:7px 0 18px;color:#888;font-size:9px;font-weight:700;letter-spacing:1.7px}
      .ft-footer-links{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:10px 24px;margin:0 auto 18px}
      .ft-footer-links a{color:#e2c58e!important;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:.3px}
      .ft-footer-links a:hover{text-decoration:underline}
      .ft-footer-disclaimer{max-width:790px;margin:0 auto;color:#999;font-size:10px;line-height:1.7;letter-spacing:0}
      .ft-footer-copy{margin:15px 0 0;color:#777;font-size:9px;letter-spacing:1px}
      @media(max-width:520px){.first-three-footer{margin-top:48px;padding:28px 18px 24px}.ft-footer-links{gap:10px 17px}}
    `;
    document.head.appendChild(style);
  }
})();