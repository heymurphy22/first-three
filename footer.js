(() => {
  "use strict";
  const existing = document.querySelector("footer");
  const footer = existing || document.createElement("footer");
  footer.className = "first-three-footer";
  footer.innerHTML = `
    <div class="ft-footer-inner">
      <div class="ft-footer-top">
        <div class="ft-footer-identity">
          <a class="ft-footer-brand" href="/first-three/" aria-label="FIRST THREE home">FIRST THREE</a>
          <p class="ft-footer-tagline">THE DAILY EDITION · INDEPENDENT NEWS COMMENTARY</p>
        </div>
        <nav class="ft-footer-nav" aria-label="Footer navigation">
          <div class="ft-footer-group">
            <h2 class="ft-footer-heading">EXPLORE</h2>
            <a href="/first-three/">Home</a>
            <a href="/first-three/story-tracker.html">Story Tracker</a>
            <a href="/first-three/archive.html">Story Archive</a>
            <a href="/first-three/analytics.html">Analytics</a>
            <a href="/first-three/sources.html">Source Directory</a>
          </div>
          <div class="ft-footer-group">
            <h2 class="ft-footer-heading">INFORMATION &amp; POLICIES</h2>
            <a href="/first-three/terms/">Terms of Use</a>
            <a href="/first-three/privacy/">Privacy Policy</a>
            <a href="/first-three/accessibility/">Accessibility</a>
            <a href="/first-three/editorial-standards/">Editorial Standards</a>
            <a href="/first-three/copyright/">Copyright &amp; Takedown</a>
            <a href="/first-three/disclaimer/">Disclaimer</a>
            <a href="https://github.com/heymurphy22/first-three/security/policy" target="_blank" rel="noopener noreferrer">Security Reporting</a>
          </div>
        </nav>
      </div>
      <div class="ft-footer-bottom">
        <p class="ft-footer-disclaimer">FIRST THREE is an independent project and is not affiliated with, endorsed by, or sponsored by ABC, ABC News, or The Walt Disney Company. All trademarks and service marks belong to their respective owners.</p>
        <p class="ft-footer-copy">© <span class="ft-current-year"></span> FIRST THREE. All rights reserved.</p>
      </div>
    </div>`;
  if (!existing) document.body.appendChild(footer);
  footer.querySelector(".ft-current-year").textContent = new Date().getFullYear();

  // Optional browser storage is used only after an explicit choice.
  const consentKey = "firstThreeStorageConsent";
  let storageChoice = null;
  try { storageChoice = localStorage.getItem(consentKey); } catch (error) {}
  if (!document.getElementById("ft-storage-notice") && !["accepted", "rejected"].includes(storageChoice)) {
    const notice = document.createElement("section");
    notice.id = "ft-storage-notice";
    notice.setAttribute("aria-label", "Browser storage choices");
    notice.innerHTML = `
      <div class="ft-storage-copy">
        <strong>YOUR PRIVACY CHOICES</strong>
        <p>FIRST THREE does not use advertising or analytics trackers. With your permission, this site can remember that you dismissed the welcome message, keep Mission Control unlocked for the current browser session, and load the embedded Google feedback form. Choose Reject to disable optional saved preferences and keep the embedded form unloaded; you can still open Google Forms directly if you choose.</p>
        <a href="/first-three/privacy/">Read the Privacy Policy</a>
      </div>
      <div class="ft-storage-actions">
        <button type="button" data-storage-choice="rejected">Reject optional storage</button>
        <button type="button" data-storage-choice="accepted">Accept optional storage</button>
      </div>`;
    document.body.appendChild(notice);
    notice.querySelectorAll("[data-storage-choice]").forEach(button => {
      button.addEventListener("click", () => {
        const choice = button.getAttribute("data-storage-choice");
        try { localStorage.setItem(consentKey, choice); } catch (error) {}
        document.dispatchEvent(new CustomEvent("firstThreeStorageConsentChanged", { detail: { choice } }));
        notice.remove();
      });
    });
  }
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
      #ft-storage-notice{position:fixed;z-index:99990;left:18px;right:18px;bottom:18px;width:min(100% - 36px,900px);margin:0 auto;padding:18px 20px;display:flex;align-items:center;justify-content:space-between;gap:20px;background:#1b1d23;border:1px solid rgba(226,197,142,.55);border-radius:12px;box-shadow:0 18px 55px rgba(0,0,0,.5);color:#eee;font:12px/1.65 "DM Sans",Arial,sans-serif}#ft-storage-notice .ft-storage-copy{min-width:0;flex:1}#ft-storage-notice strong{color:#e2c58e;font-size:10px;letter-spacing:1.5px}#ft-storage-notice p{margin:5px 0;color:#c7c5bf;font-size:11px}#ft-storage-notice a{color:#e2c58e;text-decoration:underline;text-underline-offset:3px}#ft-storage-notice .ft-storage-actions{display:flex;gap:8px;flex-wrap:wrap}#ft-storage-notice button{min-height:40px;padding:9px 12px;border:1px solid #c7a66b;border-radius:6px;background:transparent;color:#e2c58e;font:700 10px "DM Sans",Arial,sans-serif;cursor:pointer}#ft-storage-notice button[data-storage-choice="accepted"]{background:#c7a66b;color:#101114}#ft-storage-notice button:focus-visible{outline:3px solid #fff;outline-offset:3px}@media(max-width:650px){#ft-storage-notice{left:10px;right:10px;bottom:10px;width:auto;display:block;padding:15px}#ft-storage-notice .ft-storage-actions{margin-top:12px}#ft-storage-notice button{flex:1}}
      .ft-skip-link{position:fixed;z-index:100000;top:10px;left:10px;padding:12px 16px;background:#e2c58e;color:#101114!important;border-radius:6px;font-weight:800;transform:translateY(-160%);transition:transform .15s ease}.ft-skip-link:focus{transform:translateY(0);outline:3px solid #fff;outline-offset:3px}
      :where(a,button,input,select,textarea,[tabindex]):focus-visible{outline:3px solid #e2c58e!important;outline-offset:3px!important}
      @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
      .first-three-footer{display:block!important;width:100%;margin:76px 0 0;padding:48px 24px 25px;background:#15171c!important;border-top:1px solid rgba(199,166,107,.35);color:#aaa!important;text-align:left!important;font:12px/1.7 "DM Sans",Arial,sans-serif!important;letter-spacing:0!important}
      .ft-footer-inner{width:min(100%,1080px);margin:0 auto}
      .ft-footer-top{display:grid;grid-template-columns:minmax(190px,.8fr) minmax(0,1.7fr);gap:48px;align-items:start;padding-bottom:34px}
      .ft-footer-identity{padding-top:2px}
      .ft-footer-brand{display:inline-block;color:#e2c58e!important;text-decoration:none;font-size:19px;font-weight:800;letter-spacing:3px}
      .ft-footer-tagline{margin:9px 0 0;color:#888;font-size:9px;font-weight:700;letter-spacing:1.45px}
      .ft-footer-nav{display:grid;grid-template-columns:1fr 1.25fr;gap:34px}
      .ft-footer-group{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
      .ft-footer-heading{margin:0 0 7px;color:#85868d;font-size:9px;font-weight:800;letter-spacing:1.6px}
      .ft-footer-group a{color:#d8c39c!important;text-decoration:none;font-size:11px;font-weight:600;letter-spacing:.1px;transition:color .18s ease}
      .ft-footer-group a:hover{color:#fff!important;text-decoration:underline;text-underline-offset:3px}
      .ft-footer-bottom{padding-top:20px;border-top:1px solid rgba(255,255,255,.08);text-align:center}
      .ft-footer-disclaimer{max-width:790px;margin:0 auto;color:#999;font-size:10px;line-height:1.75;letter-spacing:0}
      .ft-footer-copy{margin:12px 0 0;color:#777;font-size:9px;letter-spacing:1px}
      @media(max-width:680px){.first-three-footer{margin-top:54px;padding:34px 22px 24px}.ft-footer-top{grid-template-columns:1fr;gap:28px;padding-bottom:27px}.ft-footer-nav{gap:22px}.ft-footer-brand{font-size:17px}}
      @media(max-width:390px){.ft-footer-nav{grid-template-columns:1fr 1fr;gap:14px}.ft-footer-group{gap:9px}.ft-footer-group a{font-size:10px}}
    `;
    document.head.appendChild(style);
  }
})();