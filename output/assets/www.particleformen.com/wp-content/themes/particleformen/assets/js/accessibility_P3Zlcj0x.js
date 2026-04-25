// Benefits block — toggle aria-expanded and body visibility on click
document.addEventListener("click", function (e) {
    const btn = e.target.closest(".benefits__head");
    if (btn) {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        const bodyId = btn.getAttribute("aria-controls");
        const body = document.getElementById(bodyId);
        if (body) {
            body.classList.toggle("benefits__body--open", !expanded);
        }
    }
});

document.addEventListener("click", function (e) {
    const btn = e.target.closest(".menu-toggle");
    if (!btn) return;

    const li = btn.closest(".menu-item");
    if (!li) return;

    const isOpen = li.classList.contains("is-open");

    // Close all other open menus
    document.querySelectorAll(".menu-item.is-open").forEach(item => {
        item.classList.remove("is-open");
        const toggle = item.querySelector(".menu-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
    });

    // Toggle current one
    if (!isOpen) {
        li.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
    }
});

// Stamped.io rating distribution — semantic list + progressbar roles
(function () {
    function fixStampedRatingDistribution() {
        // Container → list landmark
        document.querySelectorAll(".stamped-summary-ratings:not([role])").forEach(function (el) {
            el.setAttribute("role", "list");
            el.setAttribute("aria-label", "Rating distribution");
        });

        // Each row → listitem with full plain-text description
        document.querySelectorAll(".summary-rating:not([aria-label])").forEach(function (row) {
            var barEl     = row.querySelector(".summary-rating-bar");
            var barContent = row.querySelector(".summary-rating-bar-content");
            var countEl   = row.querySelector(".summary-rating-count");
            var titleEl   = row.querySelector(".summary-rating-title");

            var stars = barEl     ? barEl.getAttribute("data-rating")     : "";
            var pct   = barContent ? barContent.getAttribute("data-rating") : "0";
            var count = countEl   ? countEl.textContent.trim()             : "";

            if (!stars) return;

            // Row: full description for AT
            row.setAttribute("role", "listitem");
            row.setAttribute("aria-label", stars + "-star reviews: " + pct + "%, " + count + " reviews");

            // Title: hide decorative ★ glyph, expose plain text
            if (titleEl && !titleEl.getAttribute("aria-label")) {
                titleEl.setAttribute("aria-label", stars + " stars");
            }

            // Bar: progressbar role
            if (barContent && !barContent.getAttribute("role")) {
                barContent.setAttribute("role", "progressbar");
                barContent.setAttribute("aria-valuenow", pct);
                barContent.setAttribute("aria-valuemin", "0");
                barContent.setAttribute("aria-valuemax", "100");
                barContent.setAttribute("aria-label", stars + "-star ratings: " + pct + "%");
            }
        });
    }

    fixStampedRatingDistribution();
    new MutationObserver(fixStampedRatingDistribution).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io customer photos carousel — fix container, photo focus, and nav buttons
(function () {
    function fixStampedPhotosCarousel() {
        // 1. Container: remove tabindex="-1", expose as landmark
        document.querySelectorAll(".stamped-summary-photos-container").forEach(function (el) {
            el.removeAttribute("tabindex");
            if (!el.getAttribute("role")) {
                el.setAttribute("role", "region");
                el.setAttribute("aria-label", "Customer Photos");
            }
        });

        // 2. Photos: make the .photo container keyboard-operable (not the img inside it).
        //    The widget's click handler lives on .photo — so we focus .photo and fire Enter/Space there.
        document.querySelectorAll(".stamped-photos-carousel .photo:not([data-a11y-photo])").forEach(function (photo) {
            photo.setAttribute("data-a11y-photo", "true");
            if (!photo.getAttribute("role")) photo.setAttribute("role", "button");
            if (!photo.hasAttribute("tabindex") || photo.getAttribute("tabindex") === "-1") {
                photo.setAttribute("tabindex", "0");
            }
            // Decorative image inside — hide from AT
            var img = photo.querySelector("img");
            if (img) {
                img.setAttribute("aria-hidden", "true");
                img.removeAttribute("tabindex");
            }
            photo.addEventListener("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    photo.click();
                }
            });
        });

        // 3. Nav spans: promote to button role with label and keyboard activation
        [
            { sel: ".btn-slide-left",  label: "Previous customer photo" },
            { sel: ".btn-slide-right", label: "Next customer photo" },
        ].forEach(function (cfg) {
            document.querySelectorAll(cfg.sel + ":not([role])").forEach(function (btn) {
                btn.setAttribute("role", "button");
                btn.setAttribute("tabindex", "0");
                btn.setAttribute("aria-label", cfg.label);
                var icon = btn.querySelector("i");
                if (icon) icon.setAttribute("aria-hidden", "true");
                btn.addEventListener("keydown", function (e) {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        btn.click();
                    }
                });
            });
        });
    }

    fixStampedPhotosCarousel();
    new MutationObserver(fixStampedPhotosCarousel).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io review header — group metadata semantically
(function () {
    var months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

    function formatDate(text) {
        var match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (!match) return text;
        return parseInt(match[2], 10) + " " + months[parseInt(match[1], 10) - 1] + " " + match[3];
    }

    function fixVerifiedBadges() {
        document.querySelectorAll(".stamped-verified-badge:not([aria-label])").forEach(function (badge) {
            var label = badge.getAttribute("data-verified-label");
            if (!label) return;
            badge.setAttribute("role", "img");
            badge.setAttribute("aria-label", label);
        });
    }

    function fixStampedReviewHeaders() {
        fixVerifiedBadges();
        document.querySelectorAll(".stamped-review-header:not([aria-label])").forEach(function (header) {
            var author   = header.querySelector("strong.author, .author");
            var dateEl   = header.querySelector(".created");
            var verified = header.querySelector(".stamped-verified-badge");
            var location = header.querySelector("[data-location]");
            var avatar   = header.querySelector(".stamped-review-avatar");

            var parts = [];
            if (author)   parts.push(author.textContent.trim());
            if (dateEl)   parts.push(formatDate(dateEl.textContent.trim()));
            if (verified) {
                var badge = verified.getAttribute("data-verified-label");
                if (badge) parts.push(badge);
            }
            if (location) {
                var loc = location.textContent.trim();
                if (loc) parts.push(loc);
            }

            if (!parts.length) return;

            header.setAttribute("role", "group");
            header.setAttribute("aria-label", "Review by " + parts.join(", "));

            // Avatar initials are decorative — author name is in the label
            if (avatar) avatar.setAttribute("aria-hidden", "true");
        });
    }

    fixStampedReviewHeaders();
    new MutationObserver(fixStampedReviewHeaders).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io star ratings — replace aria-hidden with descriptive aria-label
(function () {
    function countStars(el) {
        var full = el.querySelectorAll(".stamped-fa-star:not(.stamped-fa-star-half):not(.stamped-fa-star-o)").length;
        var half = el.querySelectorAll(".stamped-fa-star-half").length;
        return full + (half * 0.5);
    }

    function labelStarRatings() {
        // Summary star ratings (.stamped-summary-starrating etc.)
        document.querySelectorAll(".stamped-starrating:not([aria-label])").forEach(function (el) {
            var rating = countStars(el);
            if (rating === 0) return;
            el.removeAttribute("aria-hidden");
            el.setAttribute("aria-label", "Rated " + rating + " out of 5 stars");
        });

        // Per-review star ratings — remove incorrect role="list", hide decorative icons
        document.querySelectorAll(".stamped-starratings[role='list']").forEach(function (el) {
            var rating = countStars(el);
            el.removeAttribute("role");
            el.setAttribute("aria-label", "Rating: " + (rating || el.getAttribute("aria-label")) + " out of 5 stars");
            el.querySelectorAll("i").forEach(function (icon) {
                icon.setAttribute("aria-hidden", "true");
            });
        });
    }

    labelStarRatings();
    new MutationObserver(labelStarRatings).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io review dates — add descriptive aria-label to .created elements
// The widget renders via third-party JS so we watch for DOM changes.
(function () {
    var months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

    function labelCreatedDates() {
        document.querySelectorAll(".created:not([aria-label])").forEach(function (el) {
            var text = el.textContent.trim();
            var match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (!match) return;
            var month = months[parseInt(match[1], 10) - 1];
            var day   = parseInt(match[2], 10);
            var year  = match[3];
            el.setAttribute("aria-label", "Review date: " + day + " " + month + " " + year);
        });
    }

    labelCreatedDates();
    new MutationObserver(labelCreatedDates).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io pagination — announce page changes to screen reader users
// Intercept pagination clicks directly; announce after AJAX settles.
(function () {
    var status = null;

    function ensureStatus() {
        if (document.getElementById("stamped-pagination-status")) return;
        var reviewsTab = document.querySelector("#stamped-reviews-tab");
        if (!reviewsTab) return;
        status = document.createElement("div");
        status.id = "stamped-pagination-status";
        status.className = "sr-only";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        status.setAttribute("aria-atomic", "true");
        reviewsTab.parentNode.insertBefore(status, reviewsTab);
    }

    document.addEventListener("click", function (e) {
        var link = e.target.closest(".stamped-pagination a[data-page]");
        if (!link) return;
        var page = link.getAttribute("data-page");
        if (!page) return;

        setTimeout(function () {
            var el = document.getElementById("stamped-pagination-status");
            if (!el) return;
            el.textContent = "";
            requestAnimationFrame(function () {
                el.textContent = "Reviews page " + page + " loaded";
            });
        }, 600);
    });

    function init() {
        ensureStatus();
        new MutationObserver(ensureStatus).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

// Stamped.io success message — announce dynamically via live region
(function () {
    function fixStampedMessages() {
        document.querySelectorAll(".stamped-messages:not([role])").forEach(function (el) {
            el.setAttribute("role", "status");
            el.setAttribute("aria-live", "polite");
            el.setAttribute("aria-atomic", "true");
        });
    }

    fixStampedMessages();
    new MutationObserver(fixStampedMessages).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io keyword filters — add role="button" and keyboard activation
(function () {
    function fixStampedKeywordFilters() {
        document.querySelectorAll(".stamped-summary-keywords-list li:not([role])").forEach(function (li) {
            li.setAttribute("role", "button");
            li.addEventListener("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    li.click();
                }
            });
        });
    }

    fixStampedKeywordFilters();
    new MutationObserver(fixStampedKeywordFilters).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io tabs — add aria-controls, fix tabindex management, add arrow key navigation
// Panels already have role="tabpanel" + aria-labelledby; only the tab side needs fixing.
(function () {
    function fixStampedTabs() {
        var tablist = document.querySelector(".stamped-tabs[role='tablist']:not([data-a11y-tabs])");
        if (!tablist) return;

        var tabs = Array.from(tablist.querySelectorAll("[role='tab']"));
        if (!tabs.length) return;

        tablist.setAttribute("data-a11y-tabs", "true");

        // Add aria-controls and fix initial tabindex
        tabs.forEach(function (tab) {
            var dataType = tab.getAttribute("data-type");
            if (dataType && !tab.getAttribute("aria-controls")) {
                var panelId = "stamped-" + dataType + "-tab";
                if (document.getElementById(panelId)) {
                    tab.setAttribute("aria-controls", panelId);
                }
            }
            tab.setAttribute("tabindex", tab.getAttribute("aria-selected") === "true" ? "0" : "-1");
        });

        // Keep tabindex in sync when the widget updates aria-selected / active class
        new MutationObserver(function () {
            tabs.forEach(function (tab) {
                tab.setAttribute("tabindex", tab.getAttribute("aria-selected") === "true" ? "0" : "-1");
            });
        }).observe(tablist, { subtree: true, attributes: true, attributeFilter: ["aria-selected", "class"] });

        // Arrow key navigation (ARIA tab pattern — Left/Right move and activate)
        tablist.addEventListener("keydown", function (e) {
            var currentIndex = tabs.indexOf(document.activeElement);
            if (currentIndex === -1) return;

            var nextIndex;
            if (e.key === "ArrowRight") {
                nextIndex = (currentIndex + 1) % tabs.length;
            } else if (e.key === "ArrowLeft") {
                nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
            } else {
                return;
            }

            e.preventDefault();
            tabs[nextIndex].click();
            tabs[nextIndex].focus();
        });
    }

    fixStampedTabs();
    new MutationObserver(fixStampedTabs).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io review/question toggle buttons — add aria-expanded + fix broken onkeydown
// The widget uses onkeydown="StampedFn.toggleForm(...);return false;" which fires on ANY key
// (including Tab) and prevents default, trapping keyboard users. We replace it.
(function () {
    function fixStampedToggleButtons() {
        document.querySelectorAll(
            ".stamped-summary-actions-newreview:not([data-a11y-toggle])," +
            ".stamped-summary-actions-newquestion:not([data-a11y-toggle])"
        ).forEach(function (btn) {
            btn.setAttribute("data-a11y-toggle", "true");

            // Resolve form ID — prefer aria-controls, fall back to parsing onclick
            var formId = btn.getAttribute("aria-controls");
            if (!formId) {
                var onclickVal = btn.getAttribute("onclick") || "";
                var m = onclickVal.match(/toggleForm\(\s*['"](\w+)['"]\s*,\s*['"](\d+)['"]/);
                if (m) {
                    formId = "new-" + m[1] + "-form_" + m[2];
                    btn.setAttribute("aria-controls", formId);
                }
            }

            var form = formId ? document.getElementById(formId) : null;

            function syncExpanded() {
                var isOpen = form ? form.getAttribute("aria-expanded") === "true" : false;
                btn.setAttribute("aria-expanded", String(isOpen));
            }

            syncExpanded();

            // Replace the broken onkeydown — only activate on Enter / Space
            btn.onkeydown = function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    btn.click();
                }
            };

            // Keep aria-expanded in sync when the widget shows/hides the form
            if (form) {
                new MutationObserver(syncExpanded).observe(form, {
                    attributes: true,
                    attributeFilter: ["aria-expanded", "class"],
                });
            }
        });
    }

    fixStampedToggleButtons();
    new MutationObserver(fixStampedToggleButtons).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io file upload — replace display:none on native input with sr-only equivalent
// so it stays keyboard-focusable and AT-accessible while remaining visually hidden.
(function () {
    function fixStampedFileUpload() {
        document.querySelectorAll(".stamped-file-uploader:not([data-a11y-upload])").forEach(function (wrapper) {
            var input  = wrapper.querySelector("input[type='file']");
            var label  = wrapper.querySelector("label");
            var icon   = wrapper.querySelector("i.stamped-fa-camera");

            if (!input) return;

            wrapper.setAttribute("data-a11y-upload", "true");

            // Replace display:none with sr-only so the input is keyboard-focusable
            input.style.cssText = [
                "position:absolute",
                "width:1px",
                "height:1px",
                "padding:0",
                "margin:-1px",
                "overflow:hidden",
                "clip:rect(0,0,0,0)",
                "white-space:nowrap",
                "border:0",
            ].join(";");

            // Give the label an accessible name (btn-label2 span is empty by default)
            if (label && !label.getAttribute("aria-label")) {
                label.setAttribute("aria-label", "Upload images");
            }

            // Camera icon is decorative
            if (icon) icon.setAttribute("aria-hidden", "true");

            // Visible focus indicator on the btn span when the sr-only input is focused
            var btn = wrapper.querySelector(".stamped-file-uploader-btn");
            if (btn) {
                input.addEventListener("focus", function () {
                    btn.style.outline = "3px solid #000";
                    btn.style.outlineOffset = "3px";
                });
                input.addEventListener("blur", function () {
                    btn.style.outline = "";
                    btn.style.outlineOffset = "";
                });
            }
        });
    }

    fixStampedFileUpload();
    new MutationObserver(fixStampedFileUpload).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io review form star rating — keyboard-operable radio group overlay
// The widget renders <a data-value="1-5"> stars that fire StampedFn.setRating(this) on click.
// We hide the star container from AT and inject a sr-only radio group; each radio triggers
// the matching <a> click so the widget's submit logic still fires correctly.
(function () {
    function fixStampedRatingPicker() {
        document.querySelectorAll(".stamped-form-input.stamped-starrating:not([data-a11y-radio])").forEach(function (container) {
            var stars = Array.from(container.querySelectorAll("a[data-value]"));
            if (!stars.length) return;

            container.setAttribute("data-a11y-radio", "true");
            container.setAttribute("aria-hidden", "true");
            // aria-hidden does NOT remove elements from tab order — do it explicitly
            // so the broken onkeydown="...;return false;" handlers can't trap Tab
            stars.forEach(function (star) {
                star.setAttribute("tabindex", "-1");
            });
            // The hidden #reviewRating text input sits between the label and stars
            // and gets native browser focus — remove it from tab order too
            var hiddenInput = container.parentNode.querySelector("input[name='reviewRating']");
            if (hiddenInput) hiddenInput.setAttribute("tabindex", "-1");

            var groupName = "stamped-star-" + Math.random().toString(36).slice(2, 8);
            var fieldset = document.createElement("fieldset");
            fieldset.className = "sr-only";

            var legend = document.createElement("legend");
            legend.textContent = "Your rating";
            fieldset.appendChild(legend);

            stars.forEach(function (star) {
                var val = parseInt(star.getAttribute("data-value"), 10);
                var label = document.createElement("label");
                var input = document.createElement("input");
                input.type = "radio";
                input.name = groupName;
                input.value = String(val);
                input.addEventListener("change", function () {
                    star.click();
                });
                input.addEventListener("focus", function () {
                    var wrap = container.closest(".stamped-form-review-rating") || container;
                    wrap.style.outline = "3px solid #000";
                    wrap.style.outlineOffset = "3px";
                    wrap.style.borderRadius = "2px";
                });
                input.addEventListener("blur", function () {
                    var wrap = container.closest(".stamped-form-review-rating") || container;
                    wrap.style.outline = "";
                    wrap.style.outlineOffset = "";
                    wrap.style.borderRadius = "";
                });
                label.appendChild(input);
                label.appendChild(document.createTextNode(val + (val === 1 ? " star" : " stars")));
                fieldset.appendChild(label);
            });

            container.parentNode.insertBefore(fieldset, container.nextSibling);

            // Keep radio checked state in sync when the widget updates star classes
            new MutationObserver(function () {
                var filled = container.querySelectorAll(
                    "a.stamped-fa-star:not(.stamped-fa-star-o)"
                ).length;
                if (filled > 0) {
                    var radio = fieldset.querySelector("input[value='" + filled + "']");
                    if (radio && !radio.checked) radio.checked = true;
                }
            }).observe(container, { subtree: true, attributes: true, attributeFilter: ["class"] });
        });
    }

    fixStampedRatingPicker();
    new MutationObserver(fixStampedRatingPicker).observe(document.body, { childList: true, subtree: true });
})();

// Stamped.io form controls — restore visible focus indicator on submit button and sort select
// Theme CSS may suppress the browser default outline; re-apply via JS focus/blur.
(function () {
    function applyFocusIndicator(el) {
        el.addEventListener("focus", function () {
            el.style.outline = "3px solid #4c9ffe";
            el.style.outlineOffset = "3px";
        });
        el.addEventListener("blur", function () {
            el.style.outline = "";
            el.style.outlineOffset = "";
        });
    }

    function fixStampedFormFocus() {
        document.querySelectorAll(
            "#stamped-button-submit:not([data-a11y-focus])," +
            "#stamped-sort-select:not([data-a11y-focus])"
        ).forEach(function (el) {
            el.setAttribute("data-a11y-focus", "true");
            applyFocusIndicator(el);
        });
    }

    fixStampedFormFocus();
    new MutationObserver(fixStampedFormFocus).observe(document.body, { childList: true, subtree: true });
})();

// BlueSnap — add alt text to generic card image (third-party plugin)
(function () {
    function fixBluesnapCardImage() {
        var img = document.querySelector('#card-logo img:not([data-a11y-fixed])');
        if (!img) return;
        img.setAttribute('data-a11y-fixed', 'true');
        img.setAttribute('alt', 'Accepted payment cards');
    }
    fixBluesnapCardImage();
    new MutationObserver(fixBluesnapCardImage).observe(document.body, { childList: true, subtree: true });
})();

// Ivory Search — announce AJAX results to screen readers
(function () {
    var liveRegion = document.createElement("div");
    liveRegion.setAttribute("role", "status");
    liveRegion.setAttribute("aria-live", "polite");
    liveRegion.setAttribute("aria-atomic", "true");
    liveRegion.className = "sr-only";
    document.body.appendChild(liveRegion);

    function announceResults(container) {
        var noResult = container.querySelector(".is-ajax-search-no-result");
        if (noResult) {
            liveRegion.textContent = "No results found.";
            return;
        }
        var items = container.querySelectorAll(".is-ajax-search-post");
        if (items.length > 0) {
            liveRegion.textContent = items.length + " result" + (items.length !== 1 ? "s" : "") + " found.";
        }
    }

    function watchContainer(container) {
        new MutationObserver(function () {
            if (container.style.display !== "none") {
                announceResults(container);
            }
        }).observe(container, { childList: true, subtree: true });
    }

    // Watch for dynamically injected result containers
    new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
            mutation.addedNodes.forEach(function (node) {
                if (node.nodeType === 1 && node.classList.contains("is-ajax-search-result")) {
                    watchContainer(node);
                }
            });
        });
    }).observe(document.body, { childList: true });

    // Handle containers already in the DOM
    document.querySelectorAll(".is-ajax-search-result").forEach(watchContainer);
})();

document.addEventListener("keydown", function (e) {

    // Support Enter / Space activation
    const btn = e.target.closest(".menu-toggle");
    if (btn && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        btn.click();
        return;
    }

    // Esc closes currently open menu
    if (e.key === "Escape") {
        const openItem = document.querySelector(".menu-item.is-open");
        if (openItem) {
            const toggle = openItem.querySelector(".menu-toggle");
            openItem.classList.remove("is-open");
            if (toggle) {
                toggle.setAttribute("aria-expanded", "false");
                toggle.focus();
            }
            return;
        }
    }

    // Esc dismisses help tooltip while keeping focus on the trigger
    if (e.key === "Escape") {
        const btn = document.activeElement;
        if (btn && btn.classList.contains("show-why")) {
            btn.classList.add("tooltip-dismissed");
        }
    }
});

// Remove tooltip-dismissed when focus leaves the trigger (clean state for next visit)
document.addEventListener("focusout", function (e) {
    if (e.target && e.target.classList.contains("show-why")) {
        e.target.classList.remove("tooltip-dismissed");
    }
});

// BlueSnap hosted payment iframes — add title attribute (injected dynamically by SDK)
(function () {
    var titles = {
        "bluesnap-hosted-iframe-ccn": "Credit card number",
        "bluesnap-hosted-iframe-exp": "Card expiry date",
        "bluesnap-hosted-iframe-cvv": "Card security code (CVV)",
    };

    function fixBluesnapIframes() {
        Object.keys(titles).forEach(function (id) {
            var iframe = document.getElementById(id);
            if (iframe && !iframe.getAttribute("title")) {
                iframe.setAttribute("title", titles[id]);
            }
        });
    }

    fixBluesnapIframes();
    new MutationObserver(fixBluesnapIframes).observe(document.body, { childList: true, subtree: true });
})();

// WooCommerce error notices — announce dynamically injected errors to screen readers
// BlueSnap and other payment plugins inject <div class="woocommerce-error"> without role="alert".
// We maintain a persistent assertive live region and mirror error text into it on injection.
// Also adds role="alert" on the element itself for completeness.
(function () {
    var liveRegion = null;

    function ensureLiveRegion() {
        if (liveRegion) return;
        liveRegion = document.createElement("div");
        liveRegion.className = "sr-only";
        liveRegion.setAttribute("role", "alert");
        liveRegion.setAttribute("aria-atomic", "true");
        document.body.appendChild(liveRegion);
    }

    function announceErrors() {
        var texts = [];
        document.querySelectorAll(".woocommerce-error:not([data-a11y-announced])").forEach(function (el) {
            el.setAttribute("data-a11y-announced", "true");
            if (!el.getAttribute("role")) {
                el.setAttribute("role", "alert");
            }
            var text = el.textContent.trim();
            if (text) texts.push(text);
        });

        if (texts.length && liveRegion) {
            liveRegion.textContent = "";
            requestAnimationFrame(function () {
                liveRegion.textContent = texts.join(". ");
            });
        }
    }

    function init() {
        ensureLiveRegion();
        announceErrors();
        new MutationObserver(announceErrors).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

// intl-tel-input country selector — sync aria-label from title (updated on country change)
(function () {
    function syncAriaLabel(el) {
        var label = el.getAttribute("title") || "Select country code";
        el.setAttribute("aria-label", label);
    }

    function fixItiFlags() {
        document.querySelectorAll(".iti__selected-flag:not([data-a11y-iti])").forEach(function (el) {
            el.setAttribute("data-a11y-iti", "true");
            syncAriaLabel(el);
            // Keep aria-label in sync whenever intl-tel-input updates the title
            new MutationObserver(function () {
                syncAriaLabel(el);
            }).observe(el, { attributes: true, attributeFilter: ["title"] });
        });
    }

    fixItiFlags();
    new MutationObserver(fixItiFlags).observe(document.body, { childList: true, subtree: true });
})();

// Stampedio reviews slider — add Pause/Play button (WCAG 2.2.2)
(function () {
    function initSliderPauseButton() {
        var slider = document.querySelector("#stampedio .reviews__slider");
        if (!slider || document.getElementById("stampedio-pause-btn")) return;

        var paused = false;
        var frozenHTML = null;
        var observer = null;

        var ICON_PAUSE = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="2" width="4" height="12" rx="1"/><rect x="9" y="2" width="4" height="12" rx="1"/></svg>';
        var ICON_PLAY  = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M4 2l10 6-10 6V2z"/></svg>';

        var btn = document.createElement("button");
        btn.id = "stampedio-pause-btn";
        btn.setAttribute("type", "button");
        btn.setAttribute("aria-label", "Pause reviews slider");
        btn.innerHTML = ICON_PAUSE + '<span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;">Pause</span>';
        btn.style.cssText = "position:absolute;bottom:10px;right:10px;display:flex;align-items:center;justify-content:center;width:32px;height:32px;background:rgba(0,56,177,0.85);color:#fff;border:none;border-radius:50%;cursor:pointer;padding:0;z-index:10;";

        btn.addEventListener("focus", function () { btn.style.outline = "3px solid #4c9ffe"; btn.style.outlineOffset = "3px"; });
        btn.addEventListener("blur",  function () { btn.style.outline = ""; btn.style.outlineOffset = ""; });

        btn.addEventListener("click", function () {
            paused = !paused;
            if (paused) {
                frozenHTML = slider.innerHTML;
                observer = new MutationObserver(function () {
                    if (!paused) return;
                    observer.disconnect();
                    slider.innerHTML = frozenHTML;
                    observer.observe(slider, { childList: true, subtree: true, characterData: true });
                });
                observer.observe(slider, { childList: true, subtree: true, characterData: true });
                btn.innerHTML = ICON_PLAY + '<span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;">Play</span>';
                btn.setAttribute("aria-label", "Play reviews slider");
            } else {
                if (observer) { observer.disconnect(); observer = null; }
                frozenHTML = null;
                btn.innerHTML = ICON_PAUSE + '<span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;">Pause</span>';
                btn.setAttribute("aria-label", "Pause reviews slider");
            }
        });

        var section = document.getElementById("reviewmenu1id") || slider.closest("#stampedio") || slider.parentNode;
        section.style.position = "relative";
        section.appendChild(btn);
    }

    initSliderPauseButton();
    new MutationObserver(initSliderPauseButton).observe(document.body, { childList: true, subtree: true });
})();

// Stampedio review item — promote .title div to heading role
(function () {
    function fixStampedioReviewTitles() {
        document.querySelectorAll("#stampedio .reviews__slider .item .content .title:not([role])").forEach(function (el) {
            el.setAttribute("role", "heading");
            el.setAttribute("aria-level", "2");
        });
    }

    fixStampedioReviewTitles();
    new MutationObserver(fixStampedioReviewTitles).observe(document.body, { childList: true, subtree: true });
})();

// Stampedio rating distribution — add progressbar roles and accessible row labels
(function () {
    function updateLine(line) {
        var children = line.children;
        if (children.length < 3) return;

        var starsEl     = children[0];
        var progressDiv = line.querySelector(".progress-div");
        var progressBar = line.querySelector(".progress");
        var countEl     = children[children.length - 1];

        if (!progressDiv || !progressBar) return;

        var stars      = starsEl.textContent.trim();
        var count      = countEl.textContent.trim();
        var containerW = parseFloat(progressDiv.style.width);
        var barW       = parseFloat(progressBar.style.width);
        var pct        = (containerW > 0 && barW > 0) ? Math.round((barW / containerW) * 100) : 0;

        line.setAttribute("aria-label", stars + (stars === "1" ? " star" : " stars") + ": " + count + " reviews (" + pct + "%)");
        progressBar.setAttribute("role", "progressbar");
        progressBar.setAttribute("aria-valuenow", String(pct));
        progressBar.setAttribute("aria-valuemin", "0");
        progressBar.setAttribute("aria-valuemax", "100");
        progressBar.setAttribute("aria-hidden", "true");
    }

    function fixStampedioRatingBar() {
        document.querySelectorAll(".reviews_header_summary-rating-bar .line:not([data-a11y-line])").forEach(function (line) {
            line.setAttribute("data-a11y-line", "true");
            updateLine(line);

            // React sets the bar width via useEffect after initial render — watch for it
            var progressBar = line.querySelector(".progress");
            if (progressBar) {
                new MutationObserver(function () {
                    updateLine(line);
                }).observe(progressBar, { attributes: true, attributeFilter: ["style"] });
            }
        });
    }

    fixStampedioRatingBar();
    new MutationObserver(fixStampedioRatingBar).observe(document.body, { childList: true, subtree: true });
})();

// Richpanel messenger — add aria-labels to trigger, close button, and section headings
(function () {
    function fixRichpanel() {
        document.querySelectorAll(".rp-messenger-trigger:not([aria-label])").forEach(function (el) {
            el.setAttribute("aria-label", "Open chat");
        });
        document.querySelectorAll(".rp-close-button:not([aria-label])").forEach(function (el) {
            el.setAttribute("aria-label", "Close chat");
        });
        document.querySelectorAll(".el-textarea__inner:not([aria-label])").forEach(function (el) {
            el.setAttribute("aria-label", "How can we help you?");
        });
        document.querySelectorAll(".rp-error-msg:not([role])").forEach(function (el) {
            el.setAttribute("role", "alert");
        });
        document.querySelectorAll(".rp-messenger-go-back-button:not([aria-label])").forEach(function (el) {
            el.setAttribute("aria-label", "Go back");
        });
        document.querySelectorAll(".rp-widget-header:not([role]), .rp-scenario-screen-header:not([role])").forEach(function (el) {
            el.setAttribute("role", "heading");
            el.setAttribute("aria-level", "2");
        });
    }

    fixRichpanel();
    new MutationObserver(fixRichpanel).observe(document.body, { childList: true, subtree: true });
})();

// Klaviyo sidebar form — promote "Stay Updated" span to h2 for heading structure
(function () {
    function fixKlaviyoHeading() {
        document.querySelectorAll(".klaviyo-form .ql-font-nunito-sans:not([data-a11y-heading])").forEach(function (el) {
            if (el.tagName === 'SPAN' && el.style.fontWeight === 'bold' && parseInt(el.style.fontSize, 10) >= 24) {
                el.setAttribute("data-a11y-heading", "true");
                var h2 = document.createElement("h2");
                h2.setAttribute("data-a11y-heading", "true");
                // Copy inline styles and class so visual appearance is unchanged
                h2.className = el.className;
                h2.setAttribute("style", el.getAttribute("style") + "; margin: 0;");
                h2.textContent = el.textContent;
                el.parentNode.replaceChild(h2, el);
            }
        });
    }

    fixKlaviyoHeading();
    new MutationObserver(fixKlaviyoHeading).observe(document.body, { childList: true, subtree: true });
})();