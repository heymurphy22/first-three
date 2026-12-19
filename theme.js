(function () {
    "use strict";

    // FIRST THREE — Permanent Dark Theme
    // Black and gold design. No light mode or theme toggle.

    const root = document.documentElement;

    function applyDarkTheme() {
        root.setAttribute("data-theme", "dark");
        root.style.colorScheme = "dark";

        const themeColor = document.querySelector(
            'meta[name="theme-color"]'
        );

        if (themeColor) {
            themeColor.setAttribute("content", "#101114");
        }
    }

    function removeThemeButtons() {
        document
            .querySelectorAll("#theme-toggle, .theme-toggle")
            .forEach(function (button) {
                button.remove();
            });
    }

    // Apply the permanent theme.
    applyDarkTheme();

    // Remove any remaining theme-toggle buttons.
    removeThemeButtons();

    // Keep the site dark if another script attempts to change it.
    const observer = new MutationObserver(function () {
        if (root.getAttribute("data-theme") !== "dark") {
            applyDarkTheme();
        }

        removeThemeButtons();
    });

    observer.observe(root, {
        attributes: true,
        attributeFilter: ["data-theme"]
    });

    console.log("FIRST THREE: Permanent dark theme enabled.");
})();
