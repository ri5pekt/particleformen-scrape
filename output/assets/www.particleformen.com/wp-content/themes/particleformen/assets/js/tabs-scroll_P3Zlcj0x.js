/* tabs-scroll.js — vanilla (smooth jump, kill-on-jump, IO reinit guarded) */
(() => {
    if (!window.gsap || !window.ScrollTrigger || !window.ScrollToPlugin) return;
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

    // ---------- tiny helpers ----------
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);
    const vw = () => window.innerWidth || document.documentElement.clientWidth;
    const setAll = (nodes, props) => nodes && nodes.length && gsap.set(nodes, props);
    const raf = () => new Promise((res) => requestAnimationFrame(res));
    const twoRaf = async () => {
        await raf();
        await raf();
    };

    const computeY = (target, offset = 0) => {
        if (typeof target === "number") return Math.max(0, target - offset);
        if (!target) return 0;
        const box = target.getBoundingClientRect();
        return Math.max(0, box.top + window.pageYOffset - offset);
    };

    const naturalHeight = (el) => {
        if (!el) return 0;
        const prev = el.style.height;
        el.style.height = "auto";
        const h = el.scrollHeight;
        el.style.height = prev;
        return h;
    };

    const waitImages = async (root) => {
        const imgs = $$("img", root).filter((img) => !img.complete || img.naturalWidth === 0);
        if (!imgs.length) return;
        await Promise.all(
            imgs.map((img) =>
                img.decode ? img.decode().catch(() => {}) : new Promise((res) => on(img, "load", res, { once: true }))
            )
        );
    };

    // ---------- global init flags ----------
    let inited = { desktopTabs: false, mobileTabs: false, varrosDesktop: false, varrosMobile: false };
    let initing = { desktopTabs: false, mobileTabs: false, varrosDesktop: false, varrosMobile: false };

    const markInit = (k) => {
        inited[k] = true;
        initing[k] = false;
    };
    const markIniting = (k) => {
        initing[k] = true;
    };
    const markReset = () => {
        Object.keys(inited).forEach((k) => (inited[k] = false));
        Object.keys(initing).forEach((k) => (initing[k] = false));
    };

    // ---------- KILL & REVERT all ScrollTriggers ----------
    const killAllST = () => {
        const all = ScrollTrigger.getAll();
        all.forEach((st) => st.kill(true));
        if (ScrollTrigger.clearScrollMemory) ScrollTrigger.clearScrollMemory();
        ScrollTrigger.update();
    };

    // =========================================
    // ============ BUILDERS ===================
    // =========================================

    // DESKTOP: .scroll-tabs
    const initDesktopTabs = () => {
        if (inited.desktopTabs) return;
        if (initing.desktopTabs) return;
        markIniting("desktopTabs");
        const container = $(".scroll-tabs");
        if (!container || vw() <= 950) {
            initing.desktopTabs = false;
            return;
        }
        const items = $$(".items .item", container);
        if (!items.length) {
            initing.desktopTabs = false;
            return;
        }

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: container,
                id: "desktop-scroll-tabs",
                pin: true,
                pinSpacing: true,
                scrub: true,
                start: "top 80px top",
                end: "+=250%",
                invalidateOnRefresh: true,
                anticipatePin: 1,
            },
        });

        tl.addLabel("item0");

        items.forEach((item, index) => {
            if (index >= items.length - 1) return;
            const next = items[index + 1];
            const currIdx = item.getAttribute("tab-index");
            const nextIdx = next.getAttribute("tab-index");

            const curContent = $(".content", item);
            const nextContent = $(".content", next);

            const curMark = $(".mark", item);
            const curCircle = $(".mark .circle", item);
            const curLineTop = $(".line-top", item);
            const curLineBottom = $(".line-bottom", item);

            const nextMark = $(".mark", next);
            const nextCircle = $(".mark .circle", next);
            const nextLineTop = $(".line-top", next);
            const nextLineBottom = $(".line-bottom", next);

            const curImgs = $$(`.tabs .tab[tab-index="${currIdx}"] img`);
            const nextImgs = $$(`.tabs .tab[tab-index="${nextIdx}"] img`);

            tl.to(curContent, { height: 0, duration: 0.5, ease: "none" });
            tl.to(curMark, { width: 14, height: 14, duration: 0.3 }, "<");
            tl.to(curCircle, { opacity: 0, scale: 0, duration: 0.3 }, "<");
            tl.to([curLineTop, curLineBottom], { opacity: 0, duration: 0.3 }, "<");
            tl.to(curImgs, { autoAlpha: 0, height: 0, duration: 0.3, stagger: 0.1 }, "<");

            tl.to(nextContent, { height: 56, duration: 0.3, ease: "none" });
            tl.to(nextMark, { width: 18, height: 18, duration: 0.3 }, "<");
            tl.to(nextCircle, { opacity: 0.5, scale: 1, duration: 0.3 }, "<");
            tl.to([nextLineTop, nextLineBottom], { opacity: 1, duration: 0.3 }, "<");
            tl.fromTo(
                nextImgs,
                { autoAlpha: 0, height: 0 },
                { autoAlpha: 1, height: "100%", duration: 0.3, stagger: 0.1 },
                "<-0.5"
            );

            tl.addLabel(`item${index + 1}`);
        });

        items.forEach((it, i) => {
            on(it, "click", () => {
                const html = document.documentElement,
                    prev = html.style.scrollBehavior;
                html.style.scrollBehavior = "auto";
                gsap.to(window, {
                    scrollTo: tl.scrollTrigger.labelToScroll(`item${i}`),
                    duration: 0.5,
                    ease: "none",
                    onComplete: () => (html.style.scrollBehavior = prev),
                });
            });
        });

        // Force initial refresh after setup (iPhone Chrome fix)
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
        });

        markInit("desktopTabs");
    };

    // MOBILE: .scroll-tabs-mobile
    const initMobileTabs = async () => {
        if (inited.mobileTabs) return;
        if (initing.mobileTabs) return;
        markIniting("mobileTabs");
        const container = $(".scroll-tabs-mobile");
        if (!container || vw() > 950) {
            initing.mobileTabs = false;
            return;
        }
        const items = $$(".item", container);
        if (!items.length) {
            initing.mobileTabs = false;
            return;
        }

        items.forEach((it) => {
            const content = $(".content", it);
            const mark = $(".mark", it);
            const circle = $(".mark .circle", it);
            const lines = $$(".line-top, .line-bottom", it);
            const imgs = $$("img", content);

            gsap.set(content, { height: "auto", visibility: "visible" });
            setAll(imgs, { width: "100%", opacity: 1 });
            gsap.set(mark, { width: 18, height: 18 });
            gsap.set(circle, { opacity: 0.5, scale: 1 });
            setAll(lines, { opacity: 1 });
        });

        await waitImages(container);

        items.forEach((it) => {
            const content = $(".content", it);
            content.dataset.expandedHeight = String(naturalHeight(content));
        });

        items.forEach((it, idx) => {
            if (idx === 0) return;
            const content = $(".content", it);
            const mark = $(".mark", it);
            const circle = $(".mark .circle", it);
            const lines = $$(".line-top, .line-bottom", it);
            const imgs = $$("img", content);

            gsap.set(content, { height: 0 });
            setAll(imgs, { width: 0, opacity: 0 });
            gsap.set(mark, { width: 14, height: 14 });
            gsap.set(circle, { opacity: 0, scale: 0 });
            setAll(lines, { opacity: 0 });
        });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: container,
                id: "mobile-scroll-tabs",
                scrub: true,
                pin: true,
                pinSpacing: true,
                start: "top 60px",
                end: "+=250%",
                invalidateOnRefresh: true,
                anticipatePin: 1,
            },
        });

        tl.addLabel("item0");

        items.forEach((it, idx) => {
            if (idx >= items.length - 1) return;
            const current = it;
            const next = items[idx + 1];

            const cContent = $(".content", current);
            const nContent = $(".content", next);

            const cMark = $(".mark", current);
            const cCircle = $(".mark .circle", current);
            const cLines = $$(".line-top, .line-bottom", current);

            const nMark = $(".mark", next);
            const nCircle = $(".mark .circle", next);
            const nLines = $$(".line-top, .line-bottom", next);
            const nImgs = $$("img", nContent);

            const nextH = parseInt(nContent.dataset.expandedHeight || "0", 10);

            tl.to(cContent, { height: 0, duration: 0.25, ease: "none" });
            tl.to(cMark, { width: 14, height: 14, duration: 0.3 }, "<");
            tl.to(cCircle, { opacity: 0, scale: 0, duration: 0.3 }, "<");
            tl.to(cLines, { opacity: 0, duration: 0.3 }, "<");

            tl.to(nContent, { height: nextH, duration: 0.5, ease: "none" });
            tl.fromTo(
                nImgs,
                { autoAlpha: 0, width: 0 },
                { autoAlpha: 1, width: "100%", duration: 0.3, stagger: 0.1 },
                "<"
            );
            tl.to(nMark, { width: 18, height: 18, duration: 0.3 }, "<");
            tl.to(nCircle, { opacity: 0.5, scale: 1, duration: 0.3 }, "<");
            tl.to(nLines, { opacity: 1, duration: 0.3 }, "<");

            tl.addLabel(`item${idx + 1}`);
        });

        items.forEach((it, i) => {
            on(it, "click", () => {
                gsap.to(window, {
                    scrollTo: tl.scrollTrigger.labelToScroll(`item${i}`),
                    duration: 0.5,
                    ease: "power1.out",
                });
            });
        });

        // Force initial refresh after setup (iPhone Chrome fix)
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
        });

        markInit("mobileTabs");
    };

    // VARROS (desktop)
    const initVarros = () => {
        if (inited.varrosDesktop) return;
        if (initing.varrosDesktop) return;
        markIniting("varrosDesktop");
        const section = $(".scroll-tabs-varros");
        if (!section || vw() <= 950) {
            initing.varrosDesktop = false;
            return;
        }

        const items = $$(".items .item", section);
        if (!items.length) {
            initing.varrosDesktop = false;
            return;
        }

        const ACTIVE = "#b2ada4";
        const INACTIVE = "#100f0d";
        const PIN_OFFSET = 30;

        const first = items[0];
        const firstRight = $(".part-right", first);
        const firstInner = $(".part-right .inner", first);

        const openInnerW = Math.round(firstInner.getBoundingClientRect().width);
        const cssPad = parseFloat(getComputedStyle(firstRight).paddingRight) || 40;
        const openRightW = openInnerW + cssPad;

        setAll($$(".part-right .inner", section), {
            width: openInnerW,
            minWidth: openInnerW,
            maxWidth: openInnerW,
            boxSizing: "border-box",
        });

        items.forEach((it, i) => {
            const right = $(".part-right", it);
            const imgs = $$("img", right);
            const title = $(".part-left .title", it);

            if (i === 0) {
                gsap.set(it, { flexGrow: 1 });
                gsap.set(right, {
                    width: openRightW,
                    flexBasis: openRightW,
                    paddingRight: cssPad,
                    opacity: 1,
                    overflow: "hidden",
                });
                setAll(imgs, { autoAlpha: 1 });
                gsap.set(title, { color: ACTIVE });
            } else {
                gsap.set(it, { flexGrow: 0 });
                gsap.set(right, { width: 0, flexBasis: 0, paddingRight: 0, opacity: 0, overflow: "hidden" });
                setAll(imgs, { autoAlpha: 0 });
                gsap.set(title, { color: INACTIVE });
            }
        });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: section,
                id: "varros-desktop",
                pin: true,
                pinSpacing: true,
                scrub: true,
                start: `top top+=${PIN_OFFSET}`,
                end: `+=${Math.max(0, (items.length - 1) * 100)}%`,
                invalidateOnRefresh: true,
                anticipatePin: 1,
            },
        });

        tl.addLabel("item0");

        items.forEach((_, idx) => {
            if (idx >= items.length - 1) return;

            const current = items[idx];
            const next = items[idx + 1];

            const curRight = $(".part-right", current);
            const nextRight = $(".part-right", next);

            const curImgs = $$("img", curRight);
            const nextImgs = $$("img", nextRight);

            const curTitle = $(".part-left .title", current);
            const nextTitle = $(".part-left .title", next);

            tl.to(curImgs, { autoAlpha: 0, duration: 0.2 });
            tl.to(
                curRight,
                { width: 0, flexBasis: 0, paddingRight: 0, opacity: 0, duration: 0.35, ease: "power1.inOut" },
                "<"
            );
            tl.to(current, { flexGrow: 0, duration: 0.2 }, "<");

            tl.to(next, { flexGrow: 1, duration: 0.2 }, "<");
            tl.to(
                nextRight,
                {
                    width: openRightW,
                    flexBasis: openRightW,
                    paddingRight: cssPad,
                    opacity: 1,
                    duration: 0.45,
                    ease: "power1.inOut",
                },
                "<0.05"
            );
            tl.fromTo(nextImgs, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.08 }, "<0.1");

            tl.to(curTitle, { color: INACTIVE, duration: 0.2 }, "<");
            tl.to(nextTitle, { color: ACTIVE, duration: 0.2 }, "<");

            tl.addLabel(`item${idx + 1}`);
        });

        items.forEach((it, i) => {
            on(it, "click", () => {
                gsap.to(window, {
                    scrollTo: tl.scrollTrigger.labelToScroll(`item${i}`),
                    duration: 0.5,
                    ease: "power1.out",
                });
            });
        });

        // Force initial refresh after setup (iPhone Chrome fix)
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
        });

        markInit("varrosDesktop");
    };

    // VARROS (mobile)
    const initVarrosMobile = async () => {
        if (inited.varrosMobile) return;
        if (initing.varrosMobile) return;
        markIniting("varrosMobile");
        const section = $(".scroll-tabs-varros");
        if (!section || vw() > 950) {
            initing.varrosMobile = false;
            return;
        }

        const items = $$(".items .item", section);
        if (!items.length) {
            initing.varrosMobile = false;
            return;
        }

        const ACTIVE = "#b2ada4";
        const INACTIVE = "#100f0d";
        const PIN_OFFSET = 60;

        const firstRight = $(".part-right", items[0]);
        const cs = getComputedStyle(firstRight);
        const PAD_TOP_OPEN = parseFloat(cs.paddingTop) || 20;
        const PAD_BOTTOM_OPEN = parseFloat(cs.paddingBottom) || 20;

        await waitImages(section);

        items.forEach((it) => {
            const right = $(".part-right", it);
            const inner = $(".inner", right);
            const expanded = Math.round(inner.getBoundingClientRect().height + PAD_TOP_OPEN + PAD_BOTTOM_OPEN);
            right.dataset.expandedHeight = String(expanded);
        });

        items.forEach((it, i) => {
            const right = $(".part-right", it);
            const imgs = $$("img", right);
            const title = $(".part-left .title", it);
            const expanded = parseInt(right.dataset.expandedHeight || "0", 10);

            if (i === 0) {
                gsap.set(right, {
                    height: expanded,
                    paddingTop: PAD_TOP_OPEN,
                    paddingBottom: PAD_BOTTOM_OPEN,
                    opacity: 1,
                    overflow: "hidden",
                });
                setAll(imgs, { autoAlpha: 1 });
                gsap.set(title, { color: ACTIVE });
            } else {
                gsap.set(right, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: "hidden" });
                setAll(imgs, { autoAlpha: 0 });
                gsap.set(title, { color: INACTIVE });
            }
        });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: section,
                id: "varros-mobile",
                pin: true,
                pinSpacing: true,
                scrub: true,
                start: `top top+=${PIN_OFFSET}`,
                end: `+=${Math.max(0, (items.length - 1) * 200)}%`,
                invalidateOnRefresh: true,
                anticipatePin: 1,
            },
        });

        tl.addLabel("item0");

        items.forEach((_, idx) => {
            if (idx >= items.length - 1) return;

            const current = items[idx];
            const next = items[idx + 1];

            const cRight = $(".part-right", current);
            const nRight = $(".part-right", next);

            const cImgs = $$("img", cRight);
            const nImgs = $$("img", nRight);

            const cTitle = $(".part-left .title", current);
            const nTitle = $(".part-left .title", next);

            const nextH = parseInt(nRight.dataset.expandedHeight || "0", 10);

            tl.to(cImgs, { autoAlpha: 0, duration: 0.2 });
            tl.to(
                cRight,
                { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, duration: 0.35, ease: "power1.inOut" },
                "<"
            );

            tl.to(
                nRight,
                {
                    height: nextH,
                    paddingTop: PAD_TOP_OPEN,
                    paddingBottom: PAD_BOTTOM_OPEN,
                    opacity: 1,
                    duration: 0.45,
                    ease: "power1.inOut",
                },
                "<0.05"
            );
            tl.fromTo(nImgs, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.08 }, "<0.1");

            tl.to(cTitle, { color: INACTIVE, duration: 0.2 }, "<");
            tl.to(nTitle, { color: ACTIVE, duration: 0.2 }, "<");

            tl.addLabel(`item${idx + 1}`);
        });

        items.forEach((it, i) => {
            on(it, "click", () => {
                gsap.to(window, {
                    scrollTo: tl.scrollTrigger.labelToScroll(`item${i}`),
                    duration: 0.5,
                    ease: "power1.out",
                });
            });
        });

        // Force initial refresh after setup (iPhone Chrome fix)
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
        });

        markInit("varrosMobile");
    };

    // =========================================
    // ======= BOOT / RE-INIT with IO ==========
    // =========================================

    const bootAll = () => {
        initDesktopTabs();
        initMobileTabs();
        initVarros();
        initVarrosMobile();
    };

    let reinitObserver = null;
    let ioSuppressed = false;

    const disarmObserver = () => {
        if (reinitObserver) {
            reinitObserver.disconnect();
            reinitObserver = null;
        }
        ioSuppressed = true;
    };

    const armObserver = () => {
        if (reinitObserver) return;
        ioSuppressed = false;
        const rootMargin = "200px 0px 200px 0px";
        reinitObserver = new IntersectionObserver(
            (entries) => {
                if (ioSuppressed) return;
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        // Check if any section needs initialization (not currently inited or initing)
                        const needsInit =
                            (!inited.desktopTabs && !initing.desktopTabs) ||
                            (!inited.mobileTabs && !initing.mobileTabs) ||
                            (!inited.varrosDesktop && !initing.varrosDesktop) ||
                            (!inited.varrosMobile && !initing.varrosMobile);

                        if (needsInit) {
                            bootAll();
                        }
                    }
                });
            },
            { root: null, rootMargin, threshold: 0 }
        );

        const watchTargets = [$(".scroll-tabs"), $(".scroll-tabs-mobile"), $(".scroll-tabs-varros")].filter(Boolean);
        watchTargets.forEach((t) => reinitObserver.observe(t));
    };

    // ---------- Smooth jump (no ST alive) ----------
    let activeJumpTween = null;
    const smoothJumpTo = (y, duration = 0.6) =>
        new Promise((resolve) => {
            if (activeJumpTween) {
                activeJumpTween.kill();
                activeJumpTween = null;
            }
            activeJumpTween = gsap.to(window, {
                scrollTo: y,
                duration,
                ease: "power2.out",
                onComplete: () => {
                    activeJumpTween = null;
                    resolve();
                },
                onInterrupt: () => {
                    activeJumpTween = null;
                    resolve();
                },
            });
        });

    // Kill STs → disarm IO → smooth tween → re-arm IO
    const jumpToTarget = async (target, offset = 0) => {
        const html = document.documentElement;
        const prev = html.style.scrollBehavior;
        html.style.scrollBehavior = "auto";

        disarmObserver();
        killAllST();
        markReset();
        await twoRaf();

        const y = computeY(target, offset);
        await smoothJumpTo(y, 0.6);
        await raf();

        armObserver();
        queueMicrotask(() => {
            html.style.scrollBehavior = prev;
        });
    };

    // ---------- header button (non-passive; preventDefault) ----------
    const wireHeaderButton = () => {
        const btns = $$(".header-button");
        if (!btns.length) return;

        btns.forEach((btn) => {
            on(btn, "click", async (e) => {
                if (e?.preventDefault) e.preventDefault();
                if (e?.stopImmediatePropagation) e.stopImmediatePropagation();

                let sel = btn.getAttribute("data-target");
                if (!sel && btn.tagName === "A") {
                    const href = btn.getAttribute("href") || "";
                    if (href.startsWith("#")) {
                        sel = href;
                        if (history && history.replaceState) history.replaceState(null, "", href);
                    }
                }

                const offsetAttr = btn.getAttribute("data-offset");
                const offset = offsetAttr ? parseFloat(offsetAttr) || 0 : 0;

                const targetEl =
                    (sel && document.querySelector(sel)) ||
                    document.querySelector("#price, .price, .add-to-cart, .summary, #add-to-cart") ||
                    document.querySelector(".price-section, [data-price-section]");

                await jumpToTarget(targetEl || 0, offset);
            }); // not passive
        });
    };

    // ---------- boot ----------
    const boot = () => {
        bootAll();
        armObserver();
        wireHeaderButton();
    };

    if (document.readyState !== "loading") {
        queueMicrotask(boot);
    } else {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    }
})();
